registerVehicle({ id:'armory', name:'Armory', nation:'United States', role:'Researches weapon and armour upgrades', build(K){
const {THREE, add, box, cyl, plate, frustum, group, paint, M, mats} = K;
const R = K.root, team = mats.team, G = 0.15;          // lot surface height
const PI = Math.PI;

// ---------- materials ----------
const brick = paint(0x8a4834), brickD = paint(0x74392a), stone = paint(0xcdc2a5), stoneD = paint(0xb3a88c);
const roofM = paint(0x3e4043), seamM = paint(0x5d6367), seamD = paint(0x4b5054);
const conc = paint(0xb8b3a7), concD = paint(0xa29d91), concL = paint(0xc9c5bb);
const asph = paint(0x47494c), asphL = paint(0x55575a), gravel = paint(0x8e887b);
const grass = paint(0x5a7837), grassD = paint(0x4d6a2f), earth = paint(0x6f7a43);
const odg = paint(0x4e5734), odgD = paint(0x3f472a), tan = paint(0x8f8160), wood = paint(0x9b7b4b), woodD = paint(0x7a5b35);
const yellow = paint(0xd6a020), white = M(0xe9e7e0), red = M(0xb3261e), orange = M(0xe0701c), black = mats.dark;
const steel = mats.steel, glass = mats.glass, lamp = mats.lamp, rubber = mats.rubber, brass = mats.brass;
const galv = M(0x9aa0a4, {roughness:0.55}), wireM = M(0x8e9498, {roughness:0.5, side:THREE.DoubleSide});
const doorM = paint(0x5f6a52), doorG = paint(0x6b7072), vaultM = M(0x6d7377, {roughness:0.45, metalness:0.3});
const lineY = M(0xe0b52a), lineW = M(0xe6e4dc);

// ---------- helpers ----------
function shrub(x,z,r=0.45,y=G){ return add(new THREE.IcosahedronGeometry(r,0),grassD,x,y+r*0.75,z); }
const bx = (x0,x1,y0,y1,z0,z1,m,bev=0.04,P=R) => add(box(x1-x0,y1-y0,z1-z0,bev), m, (x0+x1)/2,(y0+y1)/2,(z0+z1)/2, P);
const bc = (w,h,d,m,x,y,z,bev=0.03,P=R) => add(box(w,h,d,bev), m, x,y,z, P);
const cy = (r,h,m,x,y0,z,seg=10,P=R,r2) => add(cyl(r, r2===undefined?r:r2, h, seg), m, x, y0+h/2, z, P);
const V3 = (a) => new THREE.Vector3(a[0],a[1],a[2]);
function rod(a,b,r,m,seg=6,P=R){
  const A=V3(a), B=V3(b), d=B.clone().sub(A), L=d.length();
  const o = add(cyl(r,r,L,seg), m, (A.x+B.x)/2,(A.y+B.y)/2,(A.z+B.z)/2, P);
  o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0), d.normalize()); return o;
}
function shp(pts, holes){
  const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0],p[1])));
  (holes||[]).forEach(h => s.holes.push(new THREE.Path(h.map(p => new THREE.Vector2(p[0],p[1])))));
  return s;
}
// profile in (z,y), extruded along X from x0 to x1
function slabX(pts, x0, x1, m, bev=0.02, holes, P=R){
  const d=x1-x0, b=Math.min(bev,d*0.2);
  const g = new THREE.ExtrudeGeometry(shp(pts,holes), {depth:d-2*b, bevelEnabled:b>0.001, bevelThickness:b, bevelSize:b, bevelSegments:1, curveSegments:14});
  g.translate(0,0,b); g.rotateY(-PI/2);
  return add(g, m, x1, 0, 0, P);
}
// profile in (x,y), extruded along Z from z0 to z1
function slabZ(pts, z0, z1, m, bev=0.02, holes, P=R){
  const d=z1-z0, b=Math.min(bev,d*0.2);
  const g = new THREE.ExtrudeGeometry(shp(pts,holes), {depth:d-2*b, bevelEnabled:b>0.001, bevelThickness:b, bevelSize:b, bevelSegments:1, curveSegments:14});
  g.translate(0,0,b);
  return add(g, m, 0, 0, z0, P);
}
// semicircular arch notch points, u = horizontal coordinate
function archNotch(c, w, y0, ys, n=12, flip=false){
  const r=w/2, pts=[[c-r,y0],[c-r,ys]];
  for(let i=1;i<n;i++){ const a=PI - i/n*PI; pts.push([c+r*Math.cos(a), ys+r*Math.sin(a)]); }
  pts.push([c+r,ys],[c+r,y0]);
  return flip ? pts.reverse() : pts;
}
// window on a wall facing ±X: xf = wall face, s = +1/-1 outward
function winX(xf,s,zc,y0,y1,w,frame=stone,mull=true){
  const o=(a,b)=>[Math.min(xf+s*a,xf+s*b), Math.max(xf+s*a,xf+s*b)];
  let [a,b]=o(-0.04,0.03); bx(a,b,y0-0.09,y1+0.09,zc-w/2-0.09,zc+w/2+0.09,frame,0.01);
  [a,b]=o(0,0.05); bx(a,b,y0,y1,zc-w/2,zc+w/2,glass,0.01);
  [a,b]=o(-0.02,0.13); bx(a,b,y0-0.2,y0-0.07,zc-w/2-0.17,zc+w/2+0.17,frame,0.02);
  [a,b]=o(-0.02,0.08); bx(a,b,y1+0.07,y1+0.27,zc-w/2-0.15,zc+w/2+0.15,frame,0.02);
  if(mull){ [a,b]=o(0.03,0.08); bx(a,b,y0,y1,zc-0.03,zc+0.03,frame,0.005); if(y1-y0>1.4) bx(a,b,(y0+y1)/2-0.03,(y0+y1)/2+0.03,zc-w/2,zc+w/2,frame,0.005); }
}
function winZ(zf,s,xc,y0,y1,w,frame=stone,mull=true){
  const o=(a,b)=>[Math.min(zf+s*a,zf+s*b), Math.max(zf+s*a,zf+s*b)];
  let [a,b]=o(-0.04,0.03); bx(xc-w/2-0.09,xc+w/2+0.09,y0-0.09,y1+0.09,a,b,frame,0.01);
  [a,b]=o(0,0.05); bx(xc-w/2,xc+w/2,y0,y1,a,b,glass,0.01);
  [a,b]=o(-0.02,0.13); bx(xc-w/2-0.17,xc+w/2+0.17,y0-0.2,y0-0.07,a,b,frame,0.02);
  [a,b]=o(-0.02,0.08); bx(xc-w/2-0.15,xc+w/2+0.15,y1+0.07,y1+0.27,a,b,frame,0.02);
  if(mull){ [a,b]=o(0.03,0.08); bx(xc-0.03,xc+0.03,y0,y1,a,b,frame,0.005); if(y1-y0>1.4) bx(xc-w/2,xc+w/2,(y0+y1)/2-0.03,(y0+y1)/2+0.03,a,b,frame,0.005); }
}
// merlons around a square/rect top: x0..x1, z0..z1 outer edge, y base
function merlons(x0,x1,z0,z1,y,h=0.7,mw=0.55,md=0.32,step=1.1,skip){
  const out=[];
  const run=(ax,az,bx_,bz,ox,oz)=>{ const L=Math.hypot(bx_-ax,bz-az), n=Math.max(1,Math.round((L-mw)/step)), st=(L-mw)/n;
    for(let i=0;i<n;i++){ const t=(mw/2+i*st)/L, x=ax+(bx_-ax)*t+ox*md/2, z=az+(bz-az)*t+oz*md/2;
      if(skip && skip(x,z)) continue;
      const along = Math.abs(bx_-ax)>Math.abs(bz-az);
      out.push(bc(along?mw:md, h, along?md:mw, brick, x, y+h/2, z, 0.025)); } };
  run(x0,z0,x1,z0, 0, 1); run(x1,z0,x1,z1, -1,0); run(x1,z1,x0,z1, 0,-1); run(x0,z1,x0,z0, 1,0);
  return out;
}

// =====================================================================
// LOT  (x -20..20 front=+X, z -15..15)
// =====================================================================
bx(-20,20,0,G,-15,15,asph,0.05);
// front sidewalk + kerb, lawns, door apron
bx(18.9,20,G,G+0.07,-15,15,concL,0.02);
bx(18.75,18.9,G,G+0.12,-15,15,conc,0.02);
bx(16.0,18.75,G,G+0.06,-10.25,-8.7,grass,0.02);
bx(16.0,18.75,G,G+0.06,-3.3,-1.75,grass,0.02);
bx(16.0,18.9,G,G+0.05,-8.7,-3.3,conc,0.02);
bx(17.8,18.75,G,G+0.06,-15,-13.75,grass,0.02);
bx(17.8,18.75,G,G+0.06,1.75,5.4,grass,0.02);
// gravel band in igloo field, concrete loading pad, magazine aprons
bx(-19.9,-9.8,G,G+0.03,-14.9,10.6,gravel,0.02);
bx(-6.2,3.0,G,G+0.05,-13.9,-0.8,conc,0.02);
for(let x=-6.2+2.3; x<3; x+=2.3) bx(x-0.02,x+0.02,G+0.05,G+0.055,-13.9,-0.8,concD,0.003);
for(let z=-13.9+2.62; z<-0.9; z+=2.62) bx(-6.2,3.0,G+0.05,G+0.055,z-0.02,z+0.02,concD,0.003);

// =====================================================================
// ARMORY: headhouse (front) + drill hall (rear), fortress towers
// =====================================================================
const HZ0=-12, HZ1=0, DC=-6;           // building z extent, door centre
// --- drill hall core + side walls
bx(3.45,11.0,G,7.0,HZ0,HZ1,brick,0.03);
bx(3.3,11.0,G,G+0.7,HZ0-0.1,HZ1+0.1,stone,0.02);               // plinth
// rear wall with arched drive-through notch
slabX([[HZ0,G],...archNotch(DC,4.6,G,3.9).map(p=>[p[0],p[1]]),[HZ1,G],[HZ1,7.0],[HZ0,7.0]], 3.0,3.45, brick, 0.02);
slabX([[HZ0-0.1,G],[DC-2.3-0.25,G],[DC-2.3-0.25,G+0.7],[HZ0-0.1,G+0.7]], 2.9,3.0, stone, 0.01);
slabX([[DC+2.3+0.25,G],[HZ1+0.1,G],[HZ1+0.1,G+0.7],[DC+2.3+0.25,G+0.7]], 2.9,3.0, stone, 0.01);
// stone voussoir ring (rear)
function archRing(xf, s, c, w, ys, t=0.45){
  const r=w/2, n=14, pts=[];
  for(let i=0;i<=n;i++){ const a=PI-i/n*PI; pts.push([c+(r+t)*Math.cos(a), ys+(r+t)*Math.sin(a)]); }
  for(let i=n;i>=0;i--){ const a=PI-i/n*PI; pts.push([c+r*Math.cos(a), ys+r*Math.sin(a)]); }
  const x0 = s>0 ? xf : xf-0.12, x1 = s>0 ? xf+0.12 : xf;
  slabX(pts, x0, x1, stone, 0.015);
  bc(0.14, 0.75, 0.6, stoneD, xf+s*0.08, ys+r+0.28, c, 0.02);        // keystone
  bx(Math.min(xf,xf+s*0.1),Math.max(xf,xf+s*0.1), G+0.7, ys, c-r-t, c-r, stone, 0.01);
  bx(Math.min(xf,xf+s*0.1),Math.max(xf,xf+s*0.1), G+0.7, ys, c+r, c+r+t, stone, 0.01);
  bx(Math.min(xf,xf+s*0.16),Math.max(xf,xf+s*0.16), ys-0.12, ys+0.06, c-r-t-0.08, c-r+0.02, stoneD, 0.01);   // impost blocks
  bx(Math.min(xf,xf+s*0.16),Math.max(xf,xf+s*0.16), ys-0.12, ys+0.06, c+r-0.02, c+r+t+0.08, stoneD, 0.01);
}
archRing(3.0,-1,DC,4.6,3.9);
// roll-up door inside the arch (rear)
function rollDoor(xa,xb,c,w,ys,sd){
  slabX([[c-w/2,G],[c+w/2,G],[c+w/2,ys],...Array.from({length:11},(_,i)=>{const a=(i+1)/12*PI; return [c+w/2*Math.cos(a), ys+w/2*Math.sin(a)];}),[c-w/2,ys]], xa, xb, doorG, 0.005);
  const fa = sd>0 ? xb-0.005 : xa-0.015;
  for(let y=G+0.35; y<ys-0.05; y+=0.3) bx(fa, fa+0.02, y, y+0.06, c-w/2+0.02, c+w/2-0.02, roofM, 0.005);
  bx(fa, fa+0.03, G, G+0.2, c-w/2+0.02, c+w/2-0.02, black, 0.005);
}
rollDoor(3.40,3.46,DC,4.6,3.9,-1);
// rear corner buttress towers
for(const zc of [HZ0, HZ1]){
  bx(2.5,4.1,G,G+0.8,zc-0.8,zc+0.8,stone,0.02);
  bx(2.6,4.0,G+0.8,8.0,zc-0.7,zc+0.7,brick,0.03);
  bx(2.5,4.1,8.0,8.25,zc-0.8,zc+0.8,stone,0.02);
  bx(2.55,4.05,4.0,4.15,zc-0.75,zc+0.75,stone,0.01);
  merlons(2.5,4.1,zc-0.8,zc+0.8,8.25,0.55,0.45,0.28,0.75);
  winX(2.6,-1,zc,5.0,6.2,0.22,stone,false);
}
// side pilasters + clerestory windows
for(const x of [5.0,7.0,9.0]){
  for(const [zf,s] of [[HZ0,-1],[HZ1,1]]){
    bx(x-0.25,x+0.25,G,7.05,Math.min(zf,zf+s*0.28),Math.max(zf,zf+s*0.28),brickD,0.02);
    bx(x-0.3,x+0.3,7.0,7.2,Math.min(zf,zf+s*0.33),Math.max(zf,zf+s*0.33),stone,0.02);
  }
}
for(const x of [4.0,6.0,8.0,10.0]){
  winZ(HZ0,-1,x,3.2,6.2,0.95);
  winZ(HZ1,1,x,5.0,6.4,0.95);
}
// cornice on drill hall
bx(3.0,11.0,6.8,7.0,HZ0-0.12,HZ0+0.1,stone,0.02);
bx(3.0,11.0,6.8,7.0,HZ1-0.1,HZ1+0.12,stone,0.02);
// segmental standing-seam roof
const RC=(()=>{ const a=6.3, h=2.4, Rr=(a*a+h*h)/(2*h); return {Rr, yc:7.0+h-Rr}; })();
function arcBand(r0, r1, z0, z1){
  const n=18, pts=[], t0=Math.asin((z0-DC)/r1), t1=Math.asin((z1-DC)/r1), u0=Math.asin((z0-DC)/r0), u1=Math.asin((z1-DC)/r0);
  for(let i=0;i<=n;i++){ const t=t0+(t1-t0)*i/n; pts.push([DC+r1*Math.sin(t), RC.yc+r1*Math.cos(t)]); }
  for(let i=n;i>=0;i--){ const t=u0+(u1-u0)*i/n; pts.push([DC+r0*Math.sin(t), RC.yc+r0*Math.cos(t)]); }
  return pts;
}
slabX(arcBand(RC.Rr-0.3, RC.Rr, -12.3, 0.3), 2.75, 11.05, seamM, 0.03);
for(let x=3.0; x<11.0; x+=0.55) slabX(arcBand(RC.Rr-0.02, RC.Rr+0.06, -12.25, 0.25), x-0.025, x+0.025, seamD, 0.005);
// gable infill (rear) under the roof
{ const r=RC.Rr-0.28, pts=[[HZ0,6.95],[HZ1,6.95]]; const t0=Math.asin((HZ1-DC)/r);
  for(let i=0;i<=16;i++){ const t=t0-2*t0*i/16; pts.push([DC+r*Math.sin(t), RC.yc+r*Math.cos(t)]); }
  slabX(pts, 3.0, 3.45, brick, 0.01); }
// ridge vent + roof ventilators
bx(3.2,10.8,9.36,9.52,DC-0.35,DC+0.35,seamD,0.03);
for(const x of [4.6,7.0,9.4]){ cy(0.32,0.5,galv,x,9.45,DC,10); add(new THREE.SphereGeometry(0.36,10,6,0,PI*2,0,PI/2), galv, x, 9.95, DC); }

// --- headhouse
const HX0=11.0, HX1=16.0, HH=9.4;
bx(HX0,15.25,G,HH-0.4,HZ0,HZ1,brick,0.03);
bx(HX0,15.25,G,G+0.8,HZ0-0.12,HZ1+0.12,stone,0.02);
// front wall with drive-through notch
slabX([[HZ0,G],...archNotch(DC,4.6,G,4.1),[HZ1,G],[HZ1,HH],[HZ0,HH]], 15.25,16.0, brick, 0.02);
slabX([[HZ0,G],[DC-2.55,G],[DC-2.55,G+0.8],[HZ0,G+0.8]], 16.0,16.12, stone, 0.01);
slabX([[DC+2.55,G],[HZ1,G],[HZ1,G+0.8],[DC+2.55,G+0.8]], 16.0,16.12, stone, 0.01);
archRing(16.0,1,DC,4.6,4.1,0.5);
rollDoor(15.22,15.28,DC,4.6,4.1,1);
// headhouse parapet walls (sides/rear) and roof deck
bx(HX0,HX0+0.35,HH-0.4,HH,HZ0,HZ1,brick,0.02);
bx(HX0,15.25,HH-0.4,HH,HZ0,HZ0+0.35,brick,0.02);
bx(HX0,15.25,HH-0.4,HH,HZ1-0.35,HZ1,brick,0.02);
bx(HX0+0.35,15.25,HH-0.42,HH-0.36,HZ0+0.35,HZ1-0.35,roofM,0.01);
// cornice & string courses on headhouse
bx(HX0-0.1,16.15,HH-1.35,HH-1.1,HZ0-0.15,HZ1+0.15,stone,0.02);
bx(HX0-0.06,16.08,4.95,5.12,HZ0-0.08,HZ1+0.08,stone,0.01);
merlons(HX0-0.02,16.1,HZ0-0.02,HZ1+0.02,HH,0.7,0.55,0.32,1.05,(x,z)=>x>14.0 && (z<-10.2||z>-1.8));
// stone tablet over arch (blank) + team band
bc(0.1,0.75,3.6,stone,16.05,7.25,DC,0.02);
bc(0.08,0.55,3.3,stoneD,16.1,7.25,DC,0.01);
// front windows flanking the arch
for(const z of [-9.4,-2.6]){ winX(16.0,1,z,1.6,3.6,0.7); winX(16.0,1,z,5.6,7.4,0.7); }
// side windows of headhouse
for(const x of [12.3,13.5]){ winZ(HZ0,-1,x,1.8,3.6,0.6); winZ(HZ0,-1,x,5.6,7.3,0.6); winZ(HZ1,1,x,5.6,7.3,0.6); }

// --- front fortress towers
function tower(xc,zc,w,h){
  const x0=xc-w/2,x1=xc+w/2,z0=zc-w/2,z1=zc+w/2;
  bx(x0-0.14,x1+0.14,G,G+1.0,z0-0.14,z1+0.14,stone,0.03);
  bx(x0,x1,G+1.0,h-1.5,z0,z1,brick,0.03);
  for(const y of [4.95, 8.3]) bx(x0-0.07,x1+0.07,y,y+0.18,z0-0.07,z1+0.07,stone,0.01);
  // corbel band with brackets
  bx(x0-0.25,x1+0.25,h-1.5,h-1.0,z0-0.25,z1+0.25,stone,0.03);
  for(let u=-w/2+0.3; u<=w/2-0.3+1e-6; u+=(w-0.6)/4){
    bc(0.2,0.3,0.18,stoneD,xc+u,h-1.62,z0-0.08,0.01); bc(0.2,0.3,0.18,stoneD,xc+u,h-1.62,z1+0.08,0.01);
    bc(0.18,0.3,0.2,stoneD,x0-0.08,h-1.62,zc+u,0.01); bc(0.18,0.3,0.2,stoneD,x1+0.08,h-1.62,zc+u,0.01);
  }
  bx(x0-0.25,x1+0.25,h-1.0,h-0.7,z0-0.25,z1+0.25,brick,0.03);
  merlons(x0-0.25,x1+0.25,z0-0.25,z1+0.25,h-0.7,0.7,0.55,0.32,0.95);
  bx(x0+0.1,x1-0.1,h-0.72,h-0.68,z0+0.1,z1-0.1,roofM,0.01);
  // team band round the tower
  bx(x0-0.07,x1+0.07,9.15,9.7,z0-0.07,z1+0.07,team,0.01);
  // arrow-slit windows
  for(const y of [2.2,5.7]){
    winX(x1,1,zc,y,y+1.6,0.32,stone,false);
    winZ(zc<-6?z0:z1, zc<-6?-1:1, xc, y, y+1.6, 0.32, stone, false);
  }
  winX(x1,1,zc,8.7,9.05,0.9,stone,false);
  // roof hatch + antenna on one tower
  bx(xc-0.4,xc+0.4,h-0.7,h-0.45,zc-0.4,zc+0.4,steel,0.02);
}
tower(16.0,-12.0,3.4,12.0);
tower(16.0, 0.0,3.4,12.0);
// team band along both long sides of the main building (fascia under cornice), segmented
for(let x=3.4; x<10.9; x+=1.25){ bx(x,x+1.05,6.35,6.7,HZ0-0.04,HZ0,team,0.01); }
for(let x=3.4; x<10.9; x+=1.25){ if(x<4.9||true) bx(x,x+1.05,6.75,6.95,HZ1,HZ1+0.04,team,0.01); }
for(let x=11.2; x<14.2; x+=1.0) { bx(x,x+0.8,HH-1.6,HH-1.4,HZ0-0.04,HZ0,team,0.01); bx(x,x+0.8,HH-1.6,HH-1.4,HZ1,HZ1+0.04,team,0.01); }
for(let z=-10.2; z<-1.9; z+=1.05) bx(16.0,16.05,HH-1.7,HH-1.4,z,z+0.85,team,0.01);

// =====================================================================
// ARMS ROOM ANNEX (tilt-up concrete, vault door)
// =====================================================================
const AX0=5.0, AX1=11.0, AZ0=0.0, AZ1=5.0, AH=4.4;
bx(AX0,AX1,G,AH,AZ0,AZ1,conc,0.03);
bx(AX0-0.06,AX1,AH,AH+0.22,AZ1-0.3,AZ1+0.06,concL,0.02);
bx(AX0-0.06,AX0+0.3,AH,AH+0.22,AZ0,AZ1+0.06,concL,0.02);
bx(AX1-0.3,AX1+0.06,AH,AH+0.22,AZ0,AZ1+0.06,concL,0.02);
bx(AX0+0.3,AX1-0.3,AH-0.02,AH+0.04,AZ0,AZ1-0.3,roofM,0.01);
// panel joints
for(let x=AX0+1.5; x<AX1; x+=1.5) bx(x-0.02,x+0.02,G+0.05,AH,AZ1,AZ1+0.015,concD,0.003);
for(let z=AZ0+1.67; z<AZ1; z+=1.67){ bx(AX0-0.015,AX0,G+0.05,AH,z-0.02,z+0.02,concD,0.003); bx(AX1,AX1+0.015,G+0.05,AH,z-0.02,z+0.02,concD,0.003); }
// team fascia band
for(let x=AX0+0.15; x<AX1-0.4; x+=1.5) bx(x,x+1.2,3.75,4.05,AZ1,AZ1+0.04,team,0.01);
for(let z=AZ0+0.2; z<AZ1-0.3; z+=1.67){ bx(AX0-0.04,AX0,3.75,4.05,z,z+1.35,team,0.01); bx(AX1,AX1+0.04,3.75,4.05,z,z+1.35,team,0.01); }
// vault door on +Z face
{ const xc=8.2, zf=AZ1;
  bx(xc-1.15,xc+1.15,G,3.1,zf,zf+0.14,steel,0.03);                 // frame
  bx(xc-0.85,xc+0.85,G+0.1,2.85,zf+0.1,zf+0.3,vaultM,0.04);        // leaf
  bx(xc-0.7,xc+0.7,G+0.3,2.65,zf+0.28,zf+0.33,doorG,0.02);         // inner panel
  const hc=[xc+0.1,1.55,zf+0.36];
  const hub = add(cyl(0.09,0.09,0.12,10), steel, hc[0],hc[1],zf+0.36); hub.rotation.x=PI/2;
  const ring = add(new THREE.TorusGeometry(0.38,0.03,5,16), steel, hc[0],hc[1],zf+0.42);
  for(let i=0;i<5;i++){ const a=i/5*PI*2; rod([hc[0],hc[1],zf+0.38],[hc[0]+0.38*Math.cos(a),hc[1]+0.38*Math.sin(a),zf+0.42],0.018,steel,5); }
  for(const y of [0.6,1.5,2.4]){ bx(xc-1.05,xc-0.8,y,y+0.3,zf+0.1,zf+0.34,steel,0.02); cy(0.05,0.36,steel,xc-0.92,y-0.03,zf+0.33,8); }
  for(const y of [0.7,1.55,2.4]) bx(xc+0.85,xc+1.0,y,y+0.12,zf+0.12,zf+0.28,brass,0.01);
  bx(xc-0.3,xc+0.3,2.95,3.05,zf+0.14,zf+0.22,white,0.01);                      // blank placard
  bx(xc+1.3,xc+1.45,1.1,1.4,zf,zf+0.06,black,0.01);                             // keypad
  // personnel door + light + camera
  bx(5.7,6.75,G,2.4,zf,zf+0.08,steel,0.02); bx(5.8,6.65,G+0.05,2.3,zf+0.06,zf+0.12,doorG,0.02);
  bx(6.45,6.55,1.1,1.2,zf+0.12,zf+0.18,steel,0.01);
  bx(5.6,6.85,2.5,2.6,zf,zf+0.6,concL,0.02);                                    // canopy
  for(const x of [6.2, xc]){ bx(x-0.15,x+0.15,3.25,3.45,zf,zf+0.18,steel,0.01); bx(x-0.12,x+0.12,3.22,3.26,zf+0.04,zf+0.17,lamp,0.005); }
  bx(10.6,10.75,3.6,3.7,zf,zf+0.25,steel,0.01); bc(0.12,0.12,0.28,white,10.68,3.55,zf+0.3,0.02);   // camera
}
// annex rooftop unit + exhaust fan
bx(6.0,7.6,AH,AH+1.0,1.2,2.6,galv,0.04);
for(const x of [6.4,7.2]) cy(0.3,0.06,black,x,AH+1.0,1.9,12);
bx(6.0,7.6,AH+0.2,AH+0.8,1.18,1.2,black,0.005);
cy(0.3,0.5,galv,9.5,AH,2.2,10); cy(0.42,0.12,galv,9.5,AH+0.5,2.2,10);
rod([7.6,AH+0.4,1.9],[8.8,AH+0.4,1.9],0.05,galv,6); rod([8.8,AH+0.4,1.9],[8.8,AH,1.9],0.05,galv,6);
// bollards at annex
for(const x of [6.9,7.1+2.4,10.4]) { cy(0.11,1.0,yellow,x,G,AZ1+0.75,10); add(new THREE.SphereGeometry(0.11,8,4,0,PI*2,0,PI/2),yellow,x,G+1.0,AZ1+0.75); }
// hatched no-parking in front of vault
for(let i=0;i<7;i++){ const m=bc(0.12,0.01,1.7,lineY,7.0+i*0.38,G+0.005,AZ1+1.25,0.002); m.rotation.y=0.6; }
bx(6.6,9.8,G,G+0.012,AZ1+0.35,AZ1+0.45,lineY,0.002); bx(6.6,9.8,G,G+0.012,AZ1+2.05,AZ1+2.15,lineY,0.002);

// --- headhouse rooftop HVAC
function hvac(x,z,w,d){
  bx(x-w/2-0.1,x+w/2+0.1,HH-0.4,HH-0.25,z-d/2-0.1,z+d/2+0.1,steel,0.02);
  bx(x-w/2,x+w/2,HH-0.25,HH+0.75,z-d/2,z+d/2,concL,0.04);
  bx(x-w/2-0.01,x+w/2+0.01,HH-0.15,HH+0.55,z-d/2+0.15,z+d/2-0.15,black,0.005);
  for(const zz of [z-d/4,z+d/4]){ cy(0.38,0.05,black,x,HH+0.75,zz,14); bx(x-0.38,x+0.38,HH+0.8,HH+0.83,zz-0.02,zz+0.02,steel,0.005); bx(x-0.02,x+0.02,HH+0.8,HH+0.83,zz-0.38,zz+0.38,steel,0.005); }
}
hvac(12.6,-9.5,1.3,2.2); hvac(12.6,-4.0,1.3,2.2); hvac(14.0,-6.8,1.0,1.6);
for(const z of [-1.4,-11.0]) { cy(0.08,0.8,galv,12.0,HH-0.4,z,8); cy(0.14,0.1,galv,12.0,HH+0.4,z,8); }
rod([12.0,HH-0.1,-9.5],[11.95,HH-0.1,-4.0],0.04,black,6);

// =====================================================================
// IGLOO MAGAZINES (earth covered, concrete headwalls, steel doors)
// =====================================================================
function igloo(zc,n){
  const HX=-10.2;                                    // headwall front face
  const ell=[]; for(let i=0;i<=18;i++){ const a=PI*i/18; ell.push([zc+3.75*Math.cos(a), G+4.3*Math.pow(Math.sin(a),0.8)]); }
  slabX(ell, -16.9, HX-0.4, grass, 0.02);
  const dome=add(new THREE.SphereGeometry(1,18,8,-PI/2,PI,0,PI/2), grass, -16.9, G, zc); dome.scale.set(2.45,4.3,3.75);
  for(const dz of [-1.2,1.3]) shrub(-14.5+dz*1.5, zc+dz*1.75, 0.35, 3.8);
  bx(HX-0.55,HX,G,5.0,zc-3.3,zc+3.3,conc,0.03);                            // headwall
  bx(HX-0.6,HX+0.05,5.0,5.15,zc-3.35,zc+3.35,concL,0.02);                   // coping
  // wing walls
  for(const s of [-1,1]){
    const W=group(HX-0.3,0,zc+s*3.05); W.rotation.y=Math.atan2(-s*1.15,2.2); const L=2.75;
    slabZ([[0,G],[L,G],[L,G+1.1],[0.35,4.9],[0,4.9]], -0.18, 0.18, conc, 0.02, null, W);
    const cap=bc(Math.hypot(L-0.35,3.8)+0.05,0.12,0.42,concL,(L+0.35)/2,(G+1.1+4.9)/2+0.06,0,0.02,W); cap.rotation.z=-Math.atan2(4.9-G-1.1,L-0.35);
  }
  // steel double door + frame
  bx(HX,HX+0.08,G,3.6,zc-1.75,zc+1.75,steel,0.02);
  for(const s of [-1,1]){
    const z0=Math.min(zc+s*0.03,zc+s*1.55), z1=Math.max(zc+s*0.03,zc+s*1.55);
    bx(HX+0.06,HX+0.16,G+0.08,3.4,z0,z1,doorM,0.02);
    for(const y of [0.8,1.75,2.7]) bx(HX+0.14,HX+0.2,y,y+0.12,z0+0.06,z1-0.06,odgD,0.01);
    for(const y of [0.55,1.75,2.95]) bx(HX+0.1,HX+0.22,y,y+0.2,zc+s*1.5-0.08,zc+s*1.5+0.08,steel,0.01);
  }
  rod([HX+0.24,0.6,zc+0.18],[HX+0.24,3.0,zc+0.18],0.03,steel,6);           // locking bar
  bx(HX+0.16,HX+0.26,1.5,1.7,zc+0.1,zc+0.28,steel,0.01);
  bx(HX+0.16,HX+0.3,1.45,1.75,zc-0.25,zc-0.08,brass,0.01);                // lock box
  // apron
  bx(HX,HX+3.6,G,G+0.06,zc-3.4,zc+3.4,conc,0.02);
  // light over door
  bx(HX,HX+0.4,3.8,3.88,zc-0.12,zc+0.12,steel,0.01); bx(HX+0.15,HX+0.45,3.7,3.82,zc-0.18,zc+0.18,steel,0.01); bx(HX+0.17,HX+0.43,3.68,3.7,zc-0.15,zc+0.15,lamp,0.003);
  // fire-division placard (blank orange octagon) + number plate
  const oct = add(cyl(0.38,0.38,0.04,8), orange, HX+0.03, 4.25, zc+2.3); oct.rotation.z=PI/2; oct.rotation.x=PI/8;
  bx(HX,HX+0.04,3.95,4.4,zc-2.6,zc-1.95,white,0.005);
  bx(HX,HX+0.05,4.15,4.3,zc-2.55,zc-2.0,black,0.003);
  // lightning-protection masts and overhead wire
  const m1=[HX-0.3,zc-3.0], m2=[-17.4,zc+0.0];
  cy(0.11,5.0,galv,m1[0],5.15,m1[1],8,R,0.06);
  bx(m1[0]-0.25,m1[0]+0.25,5.0,5.2,m1[1]-0.25,m1[1]+0.25,steel,0.02);
  cy(0.35,0.3,concD,m2[0],4.2,m2[1],10);
  cy(0.12,5.9,galv,m2[0],4.5,m2[1],8,R,0.06);
  rod([m1[0],10.1,m1[1]],[m2[0],10.4,m2[1]],0.015,steel,4);
  cy(0.02,0.5,galv,m1[0],10.15,m1[1],4); cy(0.02,0.5,galv,m2[0],10.45,m2[1],4);
  rod([m1[0]+0.05,5.15,m1[1]+0.12],[m1[0]+0.05,G,m1[1]+0.12],0.012,steel,4);   // down conductor
  // ventilator on mound
  cy(0.14,1.0,galv,-16.0,4.5,zc,8); add(new THREE.ConeGeometry(0.3,0.25,8),galv,-16.0,5.6,zc);
  // apron bollards
  for(const s of [-1,1]){ cy(0.12,0.9,yellow,HX+3.3,G,zc+s*2.2,10); add(new THREE.SphereGeometry(0.12,8,4,0,PI*2,0,PI/2),yellow,HX+3.3,G+0.9,zc+s*2.2); }
}
const IGZ=[-9.6,-2.1,5.4];
IGZ.forEach((z,i)=>igloo(z,i));
// blast berms (traverses) between magazine fronts and at ends
for(const z of [-5.85,1.65]){
  frustum([[-10.75,z-1.35],[-6.9,z-1.35],[-6.9,z+1.35],[-10.75,z+1.35]],[[-10.6,z-0.35],[-7.8,z-0.35],[-7.8,z+0.35],[-10.6,z+0.35]],G,2.8,earth);
}
frustum([[-19.4,-14.4],[-6.9,-14.4],[-6.9,-13.0],[-19.4,-13.0]],[[-19.2,-13.95],[-7.8,-13.95],[-7.8,-13.5],[-19.2,-13.5]],G,2.6,earth);
frustum([[-19.4,9.0],[-6.9,9.0],[-6.9,10.6],[-19.4,10.6]],[[-19.2,9.5],[-7.8,9.5],[-7.8,10.1],[-19.2,10.1]],G,2.6,earth);

// =====================================================================
// LOADING PAD: pallets, crates, forklift, covered truck
// =====================================================================
function pallet(x,z,load,rot=0){
  const P = group(x,G+0.05,z); P.rotation.y=rot;
  for(const zz of [-0.45,0,0.45]) bx(-0.6,0.6,0,0.1,zz-0.05,zz+0.05,woodD,0.01,P);
  for(let i=0;i<5;i++){ const xx=-0.5+i*0.25; bx(xx-0.06,xx+0.06,0.1,0.14,-0.52,0.52,wood,0.01,P); }
  if(load==='crates'){
    for(const lx of [-0.29,0.29]) for(const lz of [-0.25,0.25]) for(const l of [0,1]){
      bx(lx-0.27,lx+0.27,0.14+l*0.42,0.54+l*0.42,lz-0.23,lz+0.23,l?wood:woodD,0.02,P);
    }
    for(const lx of [-0.3,0.3]) bx(lx-0.03,lx+0.03,0.14,0.99,-0.5,0.5,black,0.005,P);
  } else if(load==='cans'){
    for(let i=0;i<4;i++) for(let j=0;j<3;j++) for(const l of [0,1]){
      const xx=-0.43+i*0.287, zz=-0.32+j*0.32;
      bx(xx-0.13,xx+0.13,0.14+l*0.21,0.33+l*0.21,zz-0.14,zz+0.14,odg,0.015,P);
      if(l) bx(xx-0.05,xx+0.05,0.54,0.57,zz-0.02,zz+0.02,odgD,0.005,P);
    }
    bx(-0.03,0.03,0.14,0.58,-0.5,0.5,black,0.005,P);
  } else if(load==='shells'){
    bx(-0.58,0.58,0.14,0.2,-0.48,0.48,woodD,0.01,P); bx(-0.58,0.58,0.8,0.86,-0.48,0.48,woodD,0.01,P);
    for(let i=0;i<4;i++) for(let j=0;j<2;j++){ const xx=-0.42+i*0.28, zz=-0.22+j*0.44; cy(0.08,0.6,odgD,xx,0.2,zz,8,P); add(new THREE.ConeGeometry(0.08,0.24,8),yellow,xx,0.98,zz,P); }
    for(const sx of [-0.55,0.55]) for(const sz of [-0.45,0.45]) bx(sx-0.03,sx+0.03,0.14,0.86,sz-0.03,sz+0.03,woodD,0.005,P);
  } else if(load==='boxes'){
    for(let i=0;i<3;i++) for(const l of [0,1,2]){ const zz=-0.34+i*0.34; bx(-0.55,0.55,0.14+l*0.24,0.36+l*0.24,zz-0.15,zz+0.15,l%2?tan:odg,0.015,P); }
    for(const lx of [-0.3,0.3]) bx(lx-0.03,lx+0.03,0.14,0.87,-0.52,0.52,black,0.005,P);
  }
  return P;
}
const loads=['crates','cans','shells','boxes'];
let k=0;
for(const [x,z] of [[-4.6,-7.6],[-3.1,-7.6],[-1.6,-7.6],[-4.6,-6.1],[-3.1,-6.1],[-1.6,-6.1],[-4.6,-3.3],[-3.1,-3.3],[-1.6,-3.3],[-4.6,-1.8],[-3.1,-1.8],[0.8,-2.2],[2.1,-2.2]]) pallet(x,z,loads[(k++)%4]);
// stacked crates on pad
for(let i=0;i<3;i++) for(let l=0;l<3-i%2;l++){ bx(0.2+i*0.0,1.4,G+0.05+l*0.5,G+0.53+l*0.5,-5.2+i*0.7,-4.6+i*0.7,l%2?wood:woodD,0.02); }
// pad markings
bx(-6.1,2.9,G+0.05,G+0.058,-9.05,-8.95,lineY,0.002);
bx(-6.1,2.9,G+0.05,G+0.058,-0.95,-0.85,lineY,0.002);

// --- covered cargo truck (front +X)
function truck(x,z,rot=0){
  const T=group(x,G,z); T.rotation.y=rot;
  for(const ax of [2.3,-1.0,-2.4]) for(const s of [-1,1]){
    const t=add(cyl(0.55,0.55,0.42,14),rubber,ax,0.55,s*1.0,T); t.rotation.x=PI/2;
    const h=add(cyl(0.28,0.28,0.46,8),steel,ax,0.55,s*1.0,T); h.rotation.x=PI/2;
    const c=add(cyl(0.1,0.1,0.5,6),odgD,ax,0.55,s*1.0,T); c.rotation.x=PI/2;
  }
  for(const s of [-1,1]) bx(-3.5,3.3,0.75,1.0,s*0.45-0.1,s*0.45+0.1,black,0.02,T);
  for(const ax of [2.3,-1.0,-2.4]) rod([ax,0.55,-0.8],[ax,0.55,0.8],0.07,black,6,T);
  // cab
  bx(1.6,3.3,1.0,2.85,-1.2,1.2,odg,0.08,T);
  bx(3.3,3.6,1.0,1.95,-1.12,1.12,odg,0.05,T);
  bx(3.58,3.62,1.15,1.85,-0.7,0.7,black,0.01,T);
  for(let i=0;i<5;i++) bx(3.6,3.64,1.22+i*0.13,1.27+i*0.13,-0.65,0.65,odgD,0.005,T);
  bx(3.28,3.33,2.0,2.7,-1.08,-0.04,glass,0.01,T); bx(3.28,3.33,2.0,2.7,0.04,1.08,glass,0.01,T);
  for(const s of [-1,1]){
    bx(2.3,3.15,2.0,2.65,s*1.2-0.03,s*1.2+0.03,glass,0.01,T);
    bx(1.75,3.15,1.15,1.95,s*1.21-0.02,s*1.21+0.02,odgD,0.01,T);
    bx(2.0,3.45,1.0,1.3,s*1.32-0.18,s*1.32+0.12,odgD,0.03,T);           // fender/step
    rod([3.2,2.5,s*1.2],[3.2,2.5,s*1.55],0.025,black,5,T); bc(0.08,0.45,0.28,black,3.22,2.45,s*1.62,0.02,T);   // mirror
    bc(0.06,0.14,0.22,lamp,3.62,1.35,s*0.9,0.01,T);
    bc(0.08,0.12,0.18,red,-3.52,1.1,s*1.0,0.01,T);
    bx(-3.3,-3.25,0.3,1.02,s*1.0-0.22,s*1.0+0.22,rubber,0.01,T);            // mud flaps
    bx(1.7,2.0,0.9,1.12,s*1.4-0.15,s*1.4+0.15,black,0.02,T);                  // step
  }
  bx(3.55,3.8,0.7,1.0,-1.25,1.25,black,0.03,T);                              // bumper
  bx(2.0,2.8,2.85,3.05,-0.45,0.45,odgD,0.03,T);                               // roof hatch ring
  cy(0.18,0.06,black,2.4,3.05,0,10,T);
  cy(0.04,1.6,black,1.7,2.85,-1.05,5,T);                                       // antenna
  // fuel tank + battery box
  const ft=add(cyl(0.28,0.28,0.9,10),odgD,0.9,1.0,-1.05,T); ft.rotation.z=PI/2;
  bx(0.4,1.4,0.8,1.3,0.75,1.25,odgD,0.03,T);
  // cargo bed
  bx(-3.5,1.45,1.0,1.3,-1.24,1.24,odg,0.03,T);
  for(const s of [-1,1]) bx(-3.5,1.45,1.3,1.85,s*1.22-0.04,s*1.22+0.04,odgD,0.02,T);
  bx(-3.5,-3.42,1.3,1.85,-1.22,1.22,odgD,0.02,T);
  bx(-3.48,1.4,1.85,3.05,-1.24,1.24,tan,0.12,T);                              // canvas cover
  for(const xx of [-3.0,-1.8,-0.6,0.6]) bx(xx-0.04,xx+0.04,1.82,3.08,-1.26,1.26,paint(0x7d7052),0.02,T);
  for(const s of [-1,1]) for(const xx of [-3.2,-2.0,-0.8,0.4]) bx(xx,xx+0.08,1.86,1.98,s*1.26-0.02,s*1.26+0.02,black,0.005,T);   // tie-downs
  bx(-3.56,-3.48,1.95,2.95,-1.0,1.0,paint(0x7d7052),0.02,T);                   // rear flap
  return T;
}
truck(-2.8,-11.5,0);

// --- rough-terrain forklift with a pallet raised (front +X)
function forklift(x,z,rot=0){
  const F=group(x,G,z); F.rotation.y=rot;
  for(const [ax,r] of [[0.55,0.42],[-1.15,0.38]]) for(const s of [-1,1]){
    const t=add(cyl(r,r,0.34,12),rubber,ax,r,s*0.82,F); t.rotation.x=PI/2;
    const h=add(cyl(r*0.5,r*0.5,0.38,8),steel,ax,r,s*0.82,F); h.rotation.x=PI/2;
  }
  bx(-1.7,0.9,0.4,1.15,-0.68,0.68,yellow,0.05,F);
  bx(-2.0,-1.45,0.35,1.35,-0.78,0.78,yellow,0.06,F);
  for(const s of [-1,1]) bx(-0.1,0.9,0.75,0.95,s*0.82-0.2,s*0.82+0.2,yellow,0.03,F);
  for(const px of [-1.3,0.45]) for(const s of [-1,1]) rod([px,1.15,s*0.62],[px+(px>0?-0.1:0),2.35,s*0.62],0.04,black,6,F);
  bx(-1.4,0.45,2.33,2.4,-0.7,0.7,black,0.02,F);
  for(let i=0;i<4;i++) bx(-1.2+i*0.45,-1.15+i*0.45,2.4,2.44,-0.68,0.68,black,0.005,F);
  bx(-0.9,-0.35,1.15,1.35,-0.3,0.3,black,0.03,F); bx(-0.95,-0.85,1.35,1.9,-0.3,0.3,black,0.02,F);
  rod([0.1,1.15,0],[-0.05,1.6,0],0.03,black,5,F);
  const sw=add(new THREE.TorusGeometry(0.17,0.025,4,12),black,-0.08,1.65,0,F); sw.rotation.x=PI/2; sw.rotation.y=0.4;
  cy(0.05,0.8,black,-1.65,1.15,0.55,6,F); cy(0.08,0.12,orange,-0.5,2.44,0,8,F);
  bc(0.06,0.1,0.18,lamp,0.88,1.05,0.5,0.01,F); bc(0.06,0.1,0.18,lamp,0.88,1.05,-0.5,0.01,F);
  // mast
  for(const s of [-1,1]) bx(0.95,1.08,0.3,3.0,s*0.38-0.06,s*0.38+0.06,black,0.01,F);
  for(const y of [0.9,2.9]) bx(0.95,1.08,y,y+0.08,-0.4,0.4,black,0.01,F);
  bx(1.08,1.16,1.2,1.75,-0.5,0.5,steel,0.01,F);
  for(const s of [-1,1]){ bx(1.16,2.3,1.2,1.26,s*0.3-0.06,s*0.3+0.06,steel,0.005,F); bx(1.08,1.2,1.2,1.75,s*0.3-0.06,s*0.3+0.06,steel,0.005,F); }
  const pl = pallet(0,0,'crates'); F.add(pl); pl.position.set(1.74,1.12,0);
  return F;
}
forklift(-8.2,-11.5,0);

// =====================================================================
// WEAPONS CLEANING SHELTER
// =====================================================================
{ const X0=-6.6, X1=0.4, Z0=8.6, Z1=13.6;
  bx(X0-0.2,X1+0.2,G,G+0.12,Z0-0.2,Z1+0.2,conc,0.03);
  const posts=[]; for(const x of [X0,(X0+X1)/2,X1]) for(const z of [Z0,Z1]) posts.push([x,z]);
  for(const [x,z] of posts){ const h = z===Z0?3.2:2.8; bx(x-0.08,x+0.08,G+0.12,G+h,z-0.08,z+0.08,steel,0.01); cy(0.16,0.08,steel,x,G+0.12,z,8); }
  // mono-slope roof (high at Z0 side)
  const roof = bc(X1-X0+0.8, 0.12, Z1-Z0+0.8, seamM, (X0+X1)/2, G+3.05, (Z0+Z1)/2, 0.02);
  roof.rotation.x = Math.atan2(0.4, Z1-Z0);
  for(let x=X0-0.3; x<=X1+0.31; x+=0.45){ const r=bc(0.05,0.05,Z1-Z0+0.8,seamD,x,G+3.13,(Z0+Z1)/2,0.005); r.rotation.x=roof.rotation.x; }
  for(const z of [Z0,Z1]) bx(X0-0.4,X1+0.4,G+(z===Z0?3.0:2.6),G+(z===Z0?3.2:2.8)-0.02,z-0.1,z+0.1,steel,0.01);
  // team fascia on shelter
  bx(X0-0.4,X1+0.4,G+2.85,G+3.0,Z0-0.14,Z0-0.1,team,0.01);
  // tables with rifles
  for(const tx of [X0+1.2,X0+3.5,X0+5.8]){
    bx(tx-1.1,tx+1.1,G+0.86,G+0.92,10.6,11.6,galv,0.01);
    for(const sx of [-1,1]) for(const sz of [-1,1]) bx(tx+sx*1.0-0.03,tx+sx*1.0+0.03,G+0.12,G+0.86,11.1+sz*0.42-0.03,11.1+sz*0.42+0.03,steel,0.005);
    for(const sx of [-1,1]) bx(tx+sx*1.0-0.025,tx+sx*1.0+0.025,G+0.3,G+0.34,10.66,11.54,steel,0.005);
    for(const rz of [10.85,11.35]){
      const rx=tx-0.3+(rz>11?0.4:0);
      bx(rx-0.35,rx+0.2,G+0.92,G+1.0,rz-0.03,rz+0.03,black,0.005);
      rod([rx+0.2,G+0.96,rz],[rx+0.62,G+0.96,rz],0.012,black,5);
      bx(rx-0.62,rx-0.35,G+0.92,G+0.99,rz-0.03,rz+0.03,tan,0.005);
      bx(rx-0.1,rx-0.02,G+0.84,G+0.92,rz-0.02,rz+0.02,black,0.005);
    }
    bx(tx+0.55,tx+0.85,G+0.92,G+1.02,10.75,10.95,odg,0.01);       // cleaning kit
    bx(tx+0.5,tx+0.9,G+0.92,G+0.94,11.3,11.5,white,0.003);        // mat
    // benches
    for(const bz of [10.15,12.05]){ bx(tx-1.0,tx+1.0,G+0.44,G+0.48,bz-0.15,bz+0.15,wood,0.01); for(const sx of [-0.85,0.85]) bx(tx+sx-0.03,tx+sx+0.03,G+0.12,G+0.44,bz-0.1,bz+0.1,steel,0.005); }
  }
  // rifle rack at back
  bx(X0+0.6,X0+3.0,G+0.12,G+0.2,13.15,13.45,steel,0.01); bx(X0+0.6,X0+3.0,G+1.05,G+1.1,13.15,13.45,steel,0.01);
  for(const x of [X0+0.62,X0+2.98]) bx(x-0.03,x+0.03,G+0.12,G+1.1,13.15,13.45,steel,0.005);
  for(let i=0;i<9;i++){ const x=X0+0.85+i*0.24; rod([x,G+0.22,13.3],[x+0.04,G+1.15,13.36],0.025,black,4); }
  // clearing barrel at entrance (angled, sand-filled)
  cy(0.32,0.12,conc,X1+0.9,G,10.4,10);
  { const b=add(cyl(0.28,0.28,0.95,10),red,X1+0.9,G+0.55,10.4); b.rotation.z=0.5; }
  // solvent drum, trash can, parts washer
  cy(0.3,0.9,paint(0x2f4f7a),X0+0.3,G+0.12,12.9,12); cy(0.25,0.03,black,X0+0.3,G+1.02,12.9,10);
  cy(0.26,0.85,odg,X1-0.3,G+0.12,13.1,10);
  bx(X0+3.8,X0+5.0,G+0.12,G+0.95,12.8,13.4,paint(0xa8332a),0.03); bx(X0+3.85,X0+4.95,G+0.95,G+1.4,13.3,13.4,paint(0xa8332a),0.02);
  // sign board (blank)
  bx(X1+0.3,X1+0.4,G,G+1.6,8.1,8.18,steel,0.005); bx(X1+1.5,X1+1.6,G,G+1.6,8.1,8.18,steel,0.005);
  bx(X1+0.25,X1+1.65,G+1.1,G+1.8,8.04,8.1,white,0.01); bx(X1+0.25,X1+1.65,G+1.62,G+1.8,8.03,8.05,red,0.005);
}

// =====================================================================
// SECURITY FENCE with two rings of concertina, gate, booth, guard tower
// =====================================================================
function lattice(L,H,s=0.2,w=0.02){
  const pos=[];
  const quad=(u1,v1,u2,v2)=>{ const dx=u2-u1,dy=v2-v1,l=Math.hypot(dx,dy), nx=-dy/l*w/2, ny=dx/l*w/2;
    const p=[[u1+nx,v1+ny],[u2+nx,v2+ny],[u2-nx,v2-ny],[u1-nx,v1-ny]];
    for(const q of [0,1,2,0,2,3]) pos.push(p[q][0],p[q][1],0); };
  for(let k=-H;k<L;k+=s){ const v0=Math.max(0,-k), v1=Math.min(H,L-k); if(v1-v0>0.03) quad(v0+k,v0,v1+k,v1); }
  for(let k=s/2;k<L+H;k+=s){ const v0=Math.max(0,k-L), v1=Math.min(H,k); if(v1-v0>0.03) quad(k-v0,v0,k-v1,v1); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.computeVertexNormals(); return g;
}
const postKeys=new Set();
const PT=2.75;
function post(x,z,r=0.045,h=PT){
  const key=x.toFixed(2)+','+z.toFixed(2); if(postKeys.has(key)) return; postKeys.add(key);
  cy(r,h-G,galv,x,G,z,8); cy(r+0.02,0.06,galv,x,h-0.03,z,8);
  cy(0.12,0.06,concD,x,G,z,8);
}
let ringFlip=0;
function fenceRun(ax,az,bx_,bz){
  const L=Math.hypot(bx_-ax,bz-az), dx=(bx_-ax)/L, dz=(bz-az)/L, nx=-dz, nz=dx;
  const n=Math.max(1,Math.ceil(L/3.0)), st=L/n;
  for(let i=0;i<=n;i++){
    const x=ax+dx*st*i, z=az+dz*st*i; post(x,z);
    // Y outrigger arms
    for(const s of [-1,1]) rod([x,PT-0.05,z],[x+nx*s*0.45,PT+0.4,z+nz*s*0.45],0.018,galv,4);
  }
  for(let i=0;i<n;i++){
    const x0=ax+dx*st*i, z0=az+dz*st*i, x1=x0+dx*st, z1=z0+dz*st;
    const pan=add(lattice(st,2.2),wireM,x0,G+0.08,z0); pan.rotation.y=Math.atan2(-dz,dx);
    rod([x0,2.45,z0],[x1,2.45,z1],0.03,galv,6);                         // top rail
    rod([x0,G+0.1,z0],[x1,G+0.1,z1],0.01,galv,4);                       // bottom tension wire
    for(const s of [-1,1]){
      const ox=nx*s*0.28, oz=nz*s*0.28;
      rod([x0+ox,PT+0.24,z0+oz],[x1+ox,PT+0.24,z1+oz],0.012,galv,4);   // coil support wire
      rod([x0+nx*s*0.44,PT+0.39,z0+nz*s*0.44],[x1+nx*s*0.44,PT+0.39,z1+nz*s*0.44],0.01,galv,4); // barbed strand
      const m=Math.max(2,Math.round(st/0.42));
      for(let j=0;j<m;j++){
        const t=(j+0.5)/m, cx=x0+(x1-x0)*t+ox, cz=z0+(z1-z0)*t+oz;
        const ring=add(new THREE.TorusGeometry(0.25,0.011,3,10), wireM, cx, PT+0.24+0.245, cz);
        ring.rotation.set((ringFlip++%2?0.32:-0.32), Math.atan2(dx,dz), 0, 'YXZ');
      }
    }
  }
}
const fz=14.55, fx0=-19.55, fxR=18.55;
fenceRun(17.3,1.72,fxR,1.72);
fenceRun(fxR,1.72,fxR,5.6);
fenceRun(fxR,11.4,fxR,fz);
fenceRun(fxR,fz,fx0,fz);
fenceRun(fx0,fz,fx0,-fz);
fenceRun(fx0,-fz,16.2,-fz);
fenceRun(16.2,-fz,16.2,-13.68);
// gate posts + open swing leaves
for(const z of [5.6,11.4]){ cy(0.08,2.9,galv,fxR,G,z,10); cy(0.11,0.05,galv,fxR,3.05,z,10); cy(0.2,0.08,concD,fxR,G,z,10); }
for(const [z,s] of [[5.6,1],[11.4,-1]]){
  const zz=z+s*0.12, x0=fxR-0.15, x1=fxR-2.85;
  rod([x0,0.35,zz],[x1,0.35,zz],0.035,galv,6); rod([x0,2.2,zz],[x1,2.2,zz],0.035,galv,6);
  rod([x1,0.35,zz],[x1,2.2,zz],0.035,galv,6); rod([x0,0.35,zz],[x1,2.2,zz],0.025,galv,6);
  const pan=add(lattice(2.7,1.85),wireM,x1,0.35,zz); pan.rotation.y=0;
  for(const y of [0.6,1.9]) bx(x0-0.05,fxR+0.06,y,y+0.08,zz-0.06,zz+0.06,steel,0.01);   // hinges
  cy(0.06,0.25,rubber,x1+0.1,G,zz,8);
}
// drop-arm barrier
{ const bxp=17.4, bz=11.85;
  bx(bxp-0.3,bxp+0.3,G,G+1.05,bz-0.3,bz+0.3,yellow,0.04);
  bx(bxp-0.32,bxp+0.32,G,G+0.08,bz-0.32,bz+0.32,concD,0.01);
  cy(0.08,0.2,black,bxp,G+0.95,bz-0.35,8).rotation.x=PI/2;
  for(let i=0;i<10;i++){ const z0=bz-0.45-i*0.58; bx(bxp-0.05,bxp+0.05,G+0.95,G+1.07,z0-0.58,z0,i%2?red:white,0.01); }
  bx(bxp-0.15,bxp+0.15,G,G+0.85,bz-6.35,bz-6.05,yellow,0.02);          // arm rest post
  bx(bxp-0.4,bxp+0.4,G,G+0.012,5.6,11.4,lineW,0.002);                  // stop bar
  // sign at gate
  bx(fxR+0.25,fxR+0.31,G,2.3,12.4,12.46,steel,0.005); bx(fxR+0.25,fxR+0.31,G,2.3,13.6,13.66,steel,0.005);
  bx(fxR+0.31,fxR+0.35,1.25,2.25,12.3,13.76,white,0.01); bx(fxR+0.35,fxR+0.37,1.95,2.25,12.3,13.76,red,0.005);
}
// guard booth
{ const X0=15.0, X1=16.9, Z0=12.1, Z1=13.9;
  bx(X0-0.2,X1+0.2,G,G+0.2,Z0-0.2,Z1+0.2,conc,0.02);
  bx(X0,X1,G+0.2,1.15,Z0,Z1,concL,0.03);
  for(const [x,z] of [[X0,Z0],[X1,Z0],[X0,Z1],[X1,Z1]]) bx(x-0.06,x+0.06,1.15,2.55,z-0.06,z+0.06,white,0.01);
  bx(X0+0.05,X1-0.05,1.15,2.5,Z0+0.05,Z1-0.05,glass,0.01);
  bx(X0-0.03,X1+0.03,1.6,1.64,Z0-0.03,Z1+0.03,white,0.005);
  bx(X0-0.3,X1+0.3,2.55,2.75,Z0-0.3,Z1+0.3,white,0.03);
  bx(X0-0.32,X1+0.32,2.58,2.7,Z0-0.32,Z0-0.28,team,0.005); bx(X0-0.32,X1+0.32,2.58,2.7,Z1+0.28,Z1+0.32,team,0.005);
  bx(X1,X1+0.04,G+0.2,2.2,Z0+0.45,Z0+1.3,team,0.01);                       // team door
  bx(X0+0.5,X0+1.4,2.75,3.1,Z0+0.4,Z0+1.2,galv,0.03);                     // AC unit
  bc(0.25,0.15,0.15,lamp,X1+0.35,2.45,Z0+0.2,0.01);
  for(const [x,z] of [[X1+0.5,Z0-0.4],[X0-0.4,Z0-0.4],[X1+0.5,Z1+0.4]]) { cy(0.12,1.0,yellow,x,G,z,10); }
}
// guard tower
{ const xc=-16.8, zc=12.0, h=5.2, w=2.6;
  for(const sx of [-1,1]) for(const sz of [-1,1]){
    cy(0.35,0.3,concD,xc+sx*1.6,G,zc+sz*1.6,8);
    rod([xc+sx*1.6,G+0.3,zc+sz*1.6],[xc+sx*1.15,h,zc+sz*1.15],0.09,steel,8);
  }
  for(const y of [1.6,3.4]) for(let i=0;i<4;i++){
    const a=i*PI/2, t=(y-G)/(h-G), r=1.6-0.45*t, r2=1.6-0.45*((y+1.6-G)/(h-G));
    const c=[[1,1],[1,-1],[-1,-1],[-1,1]];
    const p0=c[i], p1=c[(i+1)%4];
    rod([xc+p0[0]*r,y,zc+p0[1]*r],[xc+p1[0]*r,y,zc+p1[1]*r],0.05,steel,6);
    rod([xc+p0[0]*r,y,zc+p0[1]*r],[xc+p1[0]*r2,Math.min(y+1.6,h),zc+p1[1]*r2],0.035,steel,5);
  }
  bx(xc-1.7,xc+1.7,h,h+0.2,zc-1.7,zc+1.7,steel,0.02);                       // deck
  bx(xc-w/2,xc+w/2,h+0.2,h+1.2,zc-w/2,zc+w/2,odg,0.03);                       // cab lower
  for(const [x,z] of [[xc-w/2,zc-w/2],[xc+w/2,zc-w/2],[xc-w/2,zc+w/2],[xc+w/2,zc+w/2]]) bx(x-0.07,x+0.07,h+1.2,h+2.4,z-0.07,z+0.07,odgD,0.01);
  bx(xc-w/2+0.05,xc+w/2-0.05,h+1.2,h+2.35,zc-w/2+0.05,zc+w/2-0.05,glass,0.01);
  bx(xc-1.75,xc+1.75,h+2.4,h+2.65,zc-1.75,zc+1.75,odgD,0.04);
  bx(xc-1.78,xc+1.78,h+2.43,h+2.6,zc-1.78,zc+1.78,team,0.02);
  frustum([[xc-1.7,zc-1.7],[xc+1.7,zc-1.7],[xc+1.7,zc+1.7],[xc-1.7,zc+1.7]],[[xc-0.3,zc-0.3],[xc+0.3,zc-0.3],[xc+0.3,zc+0.3],[xc-0.3,zc+0.3]],h+2.65,h+3.25,odgD);
  // railing around deck
  for(const [a,b] of [[[-1,-1],[1,-1]],[[1,-1],[1,1]],[[1,1],[-1,1]],[[-1,1],[-1,-1]]]){
    rod([xc+a[0]*1.65,h+1.1,zc+a[1]*1.65],[xc+b[0]*1.65,h+1.1,zc+b[1]*1.65],0.025,steel,5);
    rod([xc+a[0]*1.65,h+0.65,zc+a[1]*1.65],[xc+b[0]*1.65,h+0.65,zc+b[1]*1.65],0.02,steel,5);
  }
  for(const sx of [-1,0,1]) for(const sz of [-1,0,1]) if(sx||sz) if(Math.abs(sx)+Math.abs(sz)>0) cy(0.025,0.9,steel,xc+sx*1.65,h+0.2,zc+sz*1.65,5);
  // searchlight
  cy(0.06,0.4,steel,xc+0.9,h+2.65,zc+0.9,6);
  { const s=add(cyl(0.22,0.2,0.4,10),black,xc+0.9,h+3.2,zc+0.9); s.rotation.z=PI/2; s.rotation.y=-0.6; }
  cy(0.02,1.4,black,xc,h+3.25,zc,4);
  // ladder
  for(const s of [-1,1]) rod([xc+1.9,G,zc+s*0.25],[xc+1.72,h,zc+s*0.25],0.03,steel,5);
  for(let y=G+0.3;y<h;y+=0.3){ const xx=xc+1.9-(y-G)/(h-G)*0.18; rod([xx,y,zc-0.25],[xx,y,zc+0.25],0.015,steel,4); }
  // sandbags around base
  for(let l=0;l<3;l++) for(let i=0;i<9;i++){
    const t=i/8, off=(l%2)*0.25;
    bc(0.5,0.17,0.3,tan,xc-2.1+t*4.2+off*(i<8?1:0),G+0.09+l*0.17,zc-2.1,0.06);
    bc(0.3,0.17,0.5,tan,xc+2.1,G+0.09+l*0.17,zc-2.1+t*4.2+off*(i<8?1:0),0.06);
  }
}

// =====================================================================
// LIGHTS, SIGNS, FLAGPOLE, PROPS
// =====================================================================
function lightPole(x,z,dirx,dirz,h=8){
  cy(0.25,0.6,concD,x,G,z,10); cy(0.09,h-0.6,steel,x,G+0.6,z,8,R,0.07);
  rod([x,G+h-0.2,z],[x+dirx*1.0,G+h-0.1,z+dirz*1.0],0.04,steel,5);
  bc(0.6,0.12,0.35,steel,x+dirx*1.15,G+h-0.15,z+dirz*1.15,0.02).rotation.y=Math.atan2(-dirz,dirx);
  bc(0.5,0.02,0.28,lamp,x+dirx*1.15,G+h-0.22,z+dirz*1.15,0.005).rotation.y=Math.atan2(-dirz,dirx);
}
lightPole(-8.4,-0.2,-1,0); lightPole(-8.4,8.0,-1,0); lightPole(2.6,-0.2,1,0); lightPole(13.5,8.4,0,1); lightPole(-17.5,-12.4,1,0);
lightPole(1.5,13.6,0,-1);
// warning signs on fence (blank)
function fenceSign(x,z,nx,nz){
  const s=bc(Math.abs(nx)>0?0.03:0.6, 0.45, Math.abs(nz)>0?0.03:0.6, white, x+nx*0.06, 1.55, z+nz*0.06, 0.005);
  bc(Math.abs(nx)>0?0.035:0.6, 0.12, Math.abs(nz)>0?0.035:0.6, red, x+nx*0.07, 1.72, z+nz*0.07, 0.003);
}
for(let x=-16; x<17; x+=6.5) fenceSign(x,fz,0,1);
for(let z=-11; z<14; z+=6.5) fenceSign(fx0,z,-1,0);
for(let x=-14; x<16; x+=7) fenceSign(x,-fz,0,-1);
fenceSign(fxR,3.6,1,0);
// flagpole with team banner
{ const x=18.2, z=-9.5;
  cy(0.3,0.25,concL,x,G,z,12); cy(0.06,7.6,galv,x,G+0.25,z,8,R,0.04);
  add(new THREE.SphereGeometry(0.08,8,6),brass,x,G+7.9,z);
  const fl=bx(x-0.015,x+0.015,6.55,7.7,z-1.85,z-0.04,team,0.01);
  bx(x-0.02,x+0.02,6.6,6.7,z-1.8,z-0.06,white,0.003);
  cy(0.02,0.4,galv,x+0.05,G+0.8,z,4);
}
// monument sign (blank) at the front lawn
bx(17.0,17.6,G,G+0.4,-3.1,-1.95,stone,0.02); bx(17.1,17.5,G+0.4,G+1.4,-3.0,-2.05,brick,0.02);
bx(17.5,17.54,G+0.55,G+1.25,-2.9,-2.15,white,0.005); bx(17.0,17.6,G+1.4,G+1.5,-3.1,-1.95,stone,0.02);
bx(17.54,17.56,G+1.05,G+1.2,-2.9,-2.15,team,0.003);
// shrubs on lawns
for(const [x,z] of [[16.6,-9.8],[16.6,-9.1],[16.6,-2.6],[18.2,-2.0],[18.2,2.3],[18.2,3.3],[18.2,4.4],[18.2,-14.4]]) shrub(x,z,0.42);
// pad-mounted transformer + generator
bx(-0.2,1.6,G,G+0.15,-14.3,-13.0,conc,0.02); bx(0.0,1.4,G+0.15,G+1.3,-14.2,-13.1,paint(0x4f6b4a),0.04);
bx(0.2,1.2,G+1.3,G+1.34,-14.1,-13.2,paint(0x4f6b4a),0.01);
// yard markings: lane lines from gate
bx(4.0,18.4,G,G+0.012,8.45,8.55,lineY,0.002);
for(const x of [-6.2,-3.4,-0.6,2.2]) bx(x-0.05,x+0.05,G,G+0.012,0.2,4.9,lineW,0.002);
bx(-6.2,2.2,G,G+0.012,4.85,4.95,lineW,0.002);
// =====================================================================
// MORE DETAIL: parked HMMWVs, ISO container, quoins, downspouts, lights
// =====================================================================
function humvee(x,z,rot,col){
  const H=group(x,G,z); H.rotation.y=rot; const colD=paint(0x3c4429);
  for(const ax of [1.6,-1.55]) for(const s of [-1,1]){
    const t=add(cyl(0.43,0.43,0.34,12),rubber,ax,0.43,s*0.86,H); t.rotation.x=PI/2;
    const h=add(cyl(0.22,0.22,0.37,8),steel,ax,0.43,s*0.86,H); h.rotation.x=PI/2;
  }
  bx(-2.35,2.3,0.5,1.12,-1.08,1.08,col,0.06,H);                    // lower body
  bx(0.9,2.32,1.12,1.32,-1.02,1.02,col,0.06,H);                    // hood
  bx(2.28,2.36,0.62,1.22,-0.62,0.62,black,0.01,H);                 // grille
  for(let i=0;i<4;i++) bx(2.35,2.39,0.7+i*0.13,0.74+i*0.13,-0.58,0.58,colD,0.003,H);
  bx(-1.3,0.95,1.12,1.95,-1.0,1.0,col,0.05,H);                     // cabin
  bx(0.93,0.98,1.38,1.85,-0.92,-0.04,glass,0.005,H); bx(0.93,0.98,1.38,1.85,0.04,0.92,glass,0.005,H);
  for(const s of [-1,1]) for(const [a,b] of [[-1.15,-0.2],[-0.1,0.8]]){ bx(a,b,1.4,1.82,s*1.0-0.02,s*1.0+0.02,glass,0.005,H); bx(a+0.05,b-0.05,1.15,1.35,s*1.0-0.015,s*1.0+0.015,colD,0.005,H); }
  bx(-2.35,-1.3,1.12,1.6,-1.0,1.0,col,0.04,H);                     // rear deck/shell
  cy(0.42,0.1,colD,-0.2,1.95,0,12,H);                              // turret ring
  bx(0.1,0.18,1.95,2.45,-0.5,0.5,colD,0.02,H);                     // gunner shield
  for(const s of [-1,1]) bx(-0.4,0.15,1.95,2.35,s*0.5-0.03,s*0.5+0.03,colD,0.01,H);
  bx(2.28,2.5,0.45,0.7,-1.1,1.1,black,0.02,H);                     // bumper
  for(const s of [-1,1]){
    bc(0.05,0.12,0.18,lamp,2.37,1.0,s*0.8,0.01,H); bc(0.05,0.1,0.14,red,-2.37,0.95,s*0.85,0.01,H);
    rod([0.85,1.55,s*1.0],[0.85,1.55,s*1.25],0.02,black,4,H); bc(0.06,0.3,0.2,black,0.86,1.55,s*1.33,0.01,H);
    cy(0.025,1.8,black,-2.1,1.6,s*0.8,4,H);
  }
  return H;
}
humvee(-4.8,2.55,-PI/2,odg);
humvee(-2.0,2.55,-PI/2,tan);
// wheel stops in stalls
for(const x of [-4.8,-2.0,0.8]) bx(x-0.8,x+0.8,G,G+0.13,0.35,0.55,concL,0.02);

// ISO container along the north fence
function conex(x0,z0,len,col,colD){
  bx(x0,x0+len,G,G+2.59,z0,z0+2.44,col,0.04);
  for(let x=x0+0.35; x<x0+len-0.3; x+=0.3){ bx(x-0.05,x+0.05,G+0.12,G+2.47,z0-0.04,z0+0.005,colD,0.005); bx(x-0.05,x+0.05,G+0.12,G+2.47,z0+2.435,z0+2.48,colD,0.005); }
  for(const z of [z0,z0+2.44]) for(const x of [x0,x0+len]) bx(x-0.1,x+0.1,G,G+2.62,z-0.1,z+0.1,colD,0.01);
  bx(x0-0.05,x0+0.01,G+0.1,G+2.5,z0+0.1,z0+2.34,colD,0.01);
  for(const z of [0.45,0.95,1.5,2.0]) rod([x0-0.08,G+0.2,z0+z],[x0-0.08,G+2.4,z0+z],0.025,steel,5);
  for(const z of [0.45,0.95,1.5,2.0]) bx(x0-0.13,x0-0.03,G+1.1,G+1.2,z0+z-0.12,z0+z+0.02,steel,0.005);
  bx(x0+0.1,x0+len-0.1,G+2.59,G+2.63,z0+0.1,z0+2.34,colD,0.01);
}
conex(3.0,11.85,6.06,paint(0x6b6b4a),paint(0x5a5a3c));
// jersey barrier chicane inside the gate
function jersey(xc,zc,len){
  slabX([[-0.3,0],[0.3,0],[0.3,0.08],[0.1,0.33],[0.08,0.81],[-0.08,0.81],[-0.1,0.33],[-0.3,0.08]].map(p=>[p[0]+zc,p[1]+G]), xc-len/2, xc+len/2, concL, 0.01);
}
jersey(15.0,6.4,3.0); jersey(12.6,10.6,3.0);
// traffic cones
for(const [x,z] of [[16.6,8.5],[16.6,7.0],[13.8,8.5],[-6.5,-0.4],[2.6,-13.6]]){ bx(x-0.2,x+0.2,G,G+0.04,z-0.2,z+0.2,orange,0.01); add(new THREE.ConeGeometry(0.14,0.6,8),orange,x,G+0.34,z); cy(0.1,0.08,white,x,G+0.3,z,8); }
// dumpster
bx(3.3,5.1,G,G+1.2,-14.3,-13.1,paint(0x2f5a3a),0.05); bx(3.25,5.15,G+1.2,G+1.3,-14.35,-13.05,paint(0x264a30),0.03);
for(const x of [3.4,5.0]) bx(x-0.04,x+0.04,G+0.6,G+0.7,-13.12,-13.0,steel,0.005);

// stone quoins on the front towers
for(const zc of [-12.0, 0.0]){
  const xc=16.0, w=3.4, x0=xc-w/2, x1=xc+w/2, z0=zc-w/2, z1=zc+w/2;
  let i=0;
  for(let y=G+1.05; y<10.4; y+=0.5, i++){
    if((y>4.85&&y<5.2)||(y>8.2&&y<8.55)) continue;
    const L=i%2?0.6:0.32, S=i%2?0.32:0.6;
    for(const [cx,cz,sx,sz] of [[x0,z0,1,1],[x1,z0,-1,1],[x0,z1,1,-1],[x1,z1,-1,-1]])
      bx(Math.min(cx,cx+sx*L)-(sx>0?0.03:-0), Math.max(cx,cx+sx*L)+(sx<0?0.03:0), y, y+0.42, Math.min(cz,cz+sz*S)-(sz>0?0.03:0), Math.max(cz,cz+sz*S)+(sz<0?0.03:0), stone, 0.01);
  }
}
// quoins on rear buttress towers
for(const zc of [HZ0,HZ1]){ let i=0; for(let y=G+0.85; y<7.9; y+=0.5, i++){ if(y>3.85&&y<4.2) continue; const L=i%2?0.45:0.25;
  bx(2.57,2.57+L,y,y+0.42,zc-0.73,zc-0.73+(i%2?0.25:0.45),stone,0.01); bx(2.57,2.57+L,y,y+0.42,zc+0.73-(i%2?0.25:0.45),zc+0.73,stone,0.01); } }
// gutters + downspouts on drill hall
for(const [z,s] of [[-12.3,-1],[0.3,1]]){
  bx(2.75,11.0,6.72,6.92,Math.min(z,z+s*0.18),Math.max(z,z+s*0.18),galv,0.01);
  for(const x of [4.35,10.5]){
    const zz=z+s*0.09, yb = (s>0 && x>5) ? AH+0.2 : G;
    rod([x,6.75,zz],[x,yb+0.25,zz],0.055,galv,6);
    rod([x,yb+0.3,zz],[x+0.1,yb+0.05,zz+s*0.25],0.055,galv,6);
  }
}
// wall-pack lights
for(const x of [5.0,9.0]) { bc(0.3,0.22,0.22,steel,x,3.0,-12.39,0.02); bc(0.24,0.02,0.16,lamp,x,2.88,-12.4,0.005); }
for(const z of [-8.9,-3.1]) { bc(0.22,0.22,0.3,steel,2.89,4.6,z,0.02); bc(0.16,0.02,0.24,lamp,2.88,4.48,z,0.005); }
for(const z of [-9.4,-2.6]) { bc(0.22,0.25,0.3,steel,16.12,4.55,z,0.02); bc(0.16,0.02,0.24,lamp,16.13,4.42,z,0.005); }
// fire extinguisher stands at magazine aprons
for(const zc of IGZ){ const x=-7.2, z=zc-2.9; bx(x-0.05,x+0.05,G,G+1.3,z-0.05,z+0.05,red,0.005); bx(x-0.2,x+0.2,G+0.9,G+1.4,z-0.05,z+0.08,red,0.01); cy(0.08,0.45,red,x,G+0.4,z+0.15,8); }

}});
