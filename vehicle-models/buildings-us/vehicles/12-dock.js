registerVehicle({ id:'dock', name:'Fishing dock', nation:'United States', role:'Harbour for fishing boats and cargo ships', build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, group, paint, M, mats} = K;
  const T = mats.team;

  // ---------- materials ----------
  const water   = M(0x1d4648, {roughness:0.25});
  const ripple  = M(0x2a5a5b, {roughness:0.25});
  const wood    = paint(0x8f7d62), woodB = paint(0x857257), woodC = paint(0x9a8a70);
  const woodDk  = paint(0x5c4a36), pileM = paint(0x4d3e2f), weed = M(0x2c3a27), barn = M(0x9c9a8e);
  const gravel  = paint(0x948e83), gravelDk = paint(0x7b756b), conc = paint(0xb8b4aa), concDk = paint(0x9c988e);
  const sheet   = paint(0x5d625f), rust = paint(0x7b4c2d);
  const siding  = paint(0xd5d7d2), trim = paint(0x2f4a3e), roofM = paint(0x8e969a), doorW = paint(0xe6e5df);
  const stain   = paint(0xbfc1bb);
  const hullM   = paint(0x22302c, {side:THREE.DoubleSide}), hullTop = paint(0x2c3d38);
  const white   = paint(0xeeece4), deckM = paint(0x7d857b, {side:THREE.DoubleSide}), boot = M(0x8a2f22);
  const steel = mats.steel, dark = mats.dark, rubber = mats.rubber, glass = mats.glass, lamp = mats.lamp;
  const galv    = paint(0xa2a7a8), yellowS = paint(0xc9b458), grass = paint(0x5d6b3c), shrub = paint(0x4a5a33);
  const trapG   = paint(0x4b6845), trapK = paint(0x3a4041), trapR = paint(0x74513a), trapBand = paint(0x26302a);
  const toteW   = paint(0xd9d7cf), toteG = paint(0x4f6b55), toteO = paint(0x8a8f92);
  const ropeM   = paint(0xb9a77d), ropeG = paint(0x6f7d5c);
  const truckM  = paint(0xa9aeb2), chrome = M(0xb9bcbd, {roughness:0.4});

  // ---------- helpers ----------
  const V3 = (x,y,z) => new THREE.Vector3(x,y,z);
  const UP = V3(0,1,0), XA = V3(1,0,0);
  const R = K.root;
  function bx(w,h,d,mat,x,y0,z,bev=0.03,p=R){ return add(box(w,h,d,bev), mat, x, y0+h/2, z, p); }
  function cy(r,h,mat,x,y0,z,seg=12,p=R){ return add(cyl(r,r,h,seg), mat, x, y0+h/2, z, p); }
  function rod(a,b,r,mat,seg=6,p=R){
    const d = V3(b[0]-a[0], b[1]-a[1], b[2]-a[2]), L = d.length();
    const m = add(cyl(r,r,L,seg), mat, (a[0]+b[0])/2, (a[1]+b[1])/2, (a[2]+b[2])/2, p);
    m.quaternion.setFromUnitVectors(UP, d.normalize()); return m;
  }
  function beam(a,b,w,h,mat,p=R,bev=0.02){
    const d = V3(b[0]-a[0], b[1]-a[1], b[2]-a[2]), L = d.length();
    const m = add(box(L,h,w,bev), mat, (a[0]+b[0])/2, (a[1]+b[1])/2, (a[2]+b[2])/2, p);
    m.quaternion.setFromUnitVectors(XA, d.normalize()); return m;
  }
  let seed = 11; const rnd = () => (seed = (seed*16807) % 2147483647) / 2147483647;

  // ================= LOT: water slab + shore strip =================
  bx(32, 0.12, 20, water, 0, 0, 0, 0);
  const WT = 0.12, DECK = 2.0;
  // shore strip (x 10..16), gravel top at deck height
  bx(5.9, 1.88, 19.8, gravel, 12.95, 0.1, 0, 0.02);

  // ================= PIER STRUCTURE =================
  const PX0 = -15, PX1 = 9.7, PZ0 = -9.5, PZ1 = 1.5, PL = PX1-PX0, PW = PZ1-PZ0, PXC = (PX0+PX1)/2, PZC = (PZ0+PZ1)/2;
  const rowsX = []; for(let k=0;k<9;k++) rowsX.push(-14.7 + 3*k);
  const pz = [-9.2, -6.6, -4.0, -1.4, 1.2];
  rowsX.forEach(x => {
    pz.forEach(z => { cy(0.16, 1.3, pileM, x, 0.08, z, 10); });
    bx(0.34, 0.3, PW, woodDk, x, 1.35, PZC, 0.03);               // pile cap
  });
  [-9.25,-7.5,-5.75,-4.0,-2.25,-0.5,1.25].forEach(z => bx(PL, 0.25, 0.14, woodDk, PXC, 1.65, z, 0.02));  // stringers
  // deck planks across the pier
  { let i = 0; for(let x = PX0+0.15; x < PX1-0.1; x += 0.29, i++){ const j = PZ0 + PW*(i%2 ? 0.42 : 0.62); bx(0.26, 0.1, j-PZ0-0.01, [wood,woodB,woodC][i%3], x, 1.9, (PZ0+j)/2-0.005, 0.015); bx(0.26, 0.1, PZ1-j-0.01, [woodB,woodC,wood][i%3], x, 1.9, (j+PZ1)/2+0.005, 0.015); } }

  // ================= FISH HOUSE (mass) =================
  const FX0 = -1.5, FX1 = 6.5, FZ0 = -9, FZ1 = -3, FXC = (FX0+FX1)/2, FZC = (FZ0+FZ1)/2, WALL = 4.5, EAVE = DECK + WALL, RIDGE = EAVE + 1.25;
  bx(FX1-FX0, WALL, FZ1-FZ0, siding, FXC, DECK, FZC, 0.03);
  {
    const g = extrude([[-3,EAVE-0.02],[3,EAVE-0.02],[0,RIDGE]], FX1-FX0, siding, 0, R, 0.01);
    g.rotation.y = Math.PI/2; g.position.set(FXC, 0, FZC);
  }

  // ================= BOAT (hull) =================
  const BG = group(-2, 0, 4.8);
  const ST = [ // x, half-beam, deck y, bottom y
    [-9.0,0.05,2.62,0.10],[-8.5,0.78,2.52,0.02],[-7.4,1.6,2.34,0.0],[-5.5,2.33,2.12,0],[-2.5,2.74,1.9,0],
    [1.0,2.8,1.75,0],[4.5,2.76,1.67,0],[7.2,2.63,1.64,0],[8.6,2.5,1.64,0],[9.0,2.44,1.65,0]];
  const lerpSt = x => { for(let i=0;i<ST.length-1;i++){ const a=ST[i], b=ST[i+1]; if(x>=a[0] && x<=b[0]){ const t=(x-a[0])/(b[0]-a[0]); return [x, a[1]+(b[1]-a[1])*t, a[2]+(b[2]-a[2])*t, a[3]+(b[3]-a[3])*t]; } } return x<ST[0][0]?ST[0]:ST[ST.length-1]; };
  {
    const rings = ST.map(([x,b,t,bt]) => [[b,t],[0.97*b,1.0],[0.8*b,0.42],[0.36*b,0.1],[0,bt],[-0.36*b,0.1],[-0.8*b,0.42],[-0.97*b,1.0],[-b,t]].map(([z,y]) => [x,y,z]));
    const pos = [], push = (...ps) => ps.forEach(p => pos.push(p[0],p[1],p[2]));
    for(let i=0;i<rings.length-1;i++) for(let k=0;k<rings[i].length-1;k++){
      const a=rings[i][k], b=rings[i][k+1], c=rings[i+1][k+1], d=rings[i+1][k]; push(a,b,c, a,c,d);
    }
    const last = rings[rings.length-1]; for(let k=1;k<last.length-1;k++) push(last[0], last[k], last[k+1]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos,3)); g.computeVertexNormals();
    add(g, hullM, 0,0,0, BG);
    const dp = []; for(let i=0;i<ST.length-1;i++){ const [x0,b0,t0]=ST[i], [x1,b1,t1]=ST[i+1];
      dp.push(x0,t0,-b0, x0,t0,b0, x1,t1,b1,  x0,t0,-b0, x1,t1,b1, x1,t1,-b1); }
    const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.Float32BufferAttribute(dp,3)); dg.computeVertexNormals();
    add(dg, deckM, 0,0.005,0, BG);
  }
  // ================= PIER DETAIL =================
  rowsX.forEach((x,ri) => {
    pz.forEach(z => { cy(0.175, 0.3, weed, x, 0.1, z, 10); cy(0.17, 0.08, barn, x, 0.4, z, 10); });
    for(let j=0;j<pz.length-1;j++){ const f = (j+ri)%2; rod([x+0.17, f?0.5:1.32, pz[j]], [x+0.17, f?1.32:0.5, pz[j+1]], 0.06, woodDk, 6); }
  });
  for(let i=0;i<rowsX.length-1;i++){ const f=i%2;
    rod([rowsX[i], f?0.5:1.32, -9.37], [rowsX[i+1], f?1.32:0.5, -9.37], 0.06, woodDk, 6);
    rod([rowsX[i], f?1.32:0.5, 1.03], [rowsX[i+1], f?0.5:1.32, 1.03], 0.06, woodDk, 6);
  }
  bx(PL, 0.32, 0.08, woodDk, PXC, 1.62, PZ0-0.04, 0.02);
  bx(PL, 0.32, 0.08, woodDk, PXC, 1.62, PZ1+0.04, 0.02);
  bx(0.08, 0.32, PW, woodDk, PX0-0.04, 1.62, PZC, 0.02);
  // fender piles along the berth
  for(let k=0;k<17;k++){ const x = -14.5 + 1.5*k;
    cy(0.15, 2.3, pileM, x, 0.08, 1.64, 10); add(cyl(0.03, 0.15, 0.12, 10), pileM, x, 2.44, 1.64);
    cy(0.16, 0.28, weed, x, 0.1, 1.64, 10);
    if(k<16) bx(1.2, 0.22, 0.2, woodDk, x+0.75, 1.68, 1.63, 0.02);   // chock between fender piles
  }
  // steel ladder down to the water
  [-6.45,-6.05].forEach(x => { rod([x,0.1,1.72],[x,2.0,1.72],0.025,galv,6); rod([x,2.0,1.72],[x,2.55,1.45],0.025,galv,6); rod([x,2.55,1.45],[x,2.0,1.2],0.025,galv,6); });
  for(let y=0.35;y<2.0;y+=0.3) rod([-6.45,y,1.72],[-6.05,y,1.72],0.02,galv,5);
  // bulkhead (steel sheet piling) and concrete cap along the shore
  for(let i=0,z=-9.7;z<10;z+=0.6,i++){
    if(i%2===0) bx(0.2, 1.86, 0.36, sheet, 9.9, 0.1, z, 0.02); else bx(0.08, 1.86, 0.3, sheet, 9.96, 0.1, z, 0.01);
    if(i%4===2) bx(0.03, 0.9+rnd()*0.6, 0.12, rust, 9.79, 0.5, z, 0.005);
  }
  bx(0.7, 0.24, 20, conc, 10.0, 1.84, 0, 0.03);
  // bollards & cleats on the berth edge
  function bollard(x,z){ cy(0.22,0.05,dark,x,DECK,z,12); add(cyl(0.12,0.15,0.42,12),dark,x,DECK+0.25,z); cy(0.19,0.08,dark,x,DECK+0.45,z,12); }
  [-12.5,-7.8,-3.0,2.0,8.6].forEach(x => bollard(x, 0.95));
  function cleat(x,z,p=R,y=DECK){ bx(0.09,0.09,0.12,steel,x-0.12,y,z,0.01,p); bx(0.09,0.09,0.12,steel,x+0.12,y,z,0.01,p); bx(0.5,0.05,0.09,steel,x,y+0.09,z,0.01,p); }
  [-10.2,-5.2,0.2,5.6].forEach(x => cleat(x, 1.25));
  // guard rail on the far edge
  for(let x=-14.85;x<-1.6;x+=1.6) bx(0.12,1.0,0.12,woodDk,x,DECK,-9.4,0.02);
  [2.5,2.92].forEach(y => bx(13.4,0.1,0.06,wood,-8.2,y,-9.48,0.01));
  // pier lights
  function lampPost(x,z,h,armDir){
    bx(0.3,0.04,0.3,steel,x,DECK,z,0.01); cy(0.06,h,galv,x,DECK,z,8);
    rod([x,DECK+h-0.05,z],[x,DECK+h+0.1,z+armDir*0.9],0.035,galv,6);
    bx(0.32,0.12,0.5,dark,x,DECK+h+0.04,z+armDir*1.05,0.02); bx(0.26,0.03,0.4,lamp,x,DECK+h+0.02,z+armDir*1.05,0.005);
  }
  lampPost(-13.2,-9.25,4.2,1); lampPost(-7.0,-9.25,4.2,1);
  // navigation-light piling at the seaward corner
  {
    const x=-15.3, z=1.75;
    cy(0.24, 5.0, pileM, x, 0.08, z, 12); cy(0.25,0.32,weed,x,0.1,z,12); add(cyl(0.05,0.25,0.15,12),pileM,x,5.15,z);
    cy(0.14,0.1,dark,x,5.2,z,10);
    add(cyl(0.11,0.11,0.24,10), M(0x47d16f,{emissive:new THREE.Color(0x1f9a45), roughness:0.3}), x, 5.42, z);
    cy(0.13,0.05,dark,x,5.54,z,10); add(cyl(0.01,0.06,0.12,8),dark,x,5.65,z);
    rod([x,4.7,z+0.22],[x,4.95,z+0.55],0.03,galv,6); const sp = bx(0.5,0.04,0.38,M(0x1d2a3a,{roughness:0.35}),x,4.95,z+0.6,0.01); sp.rotation.x = 0.5;
    bx(0.06,0.9,0.9,M(0x2e6a3c),x-0.27,3.0,z,0.02); bx(0.07,0.22,0.36,white,x-0.3,3.95,z,0.01);
    cy(0.06,0.06,steel,x-0.2,3.9,z,6);
  }
  // fuel pump on the pier
  {
    const x=-12.9, z=0.35;
    bx(1.1,0.08,0.8,concDk,x,DECK,z,0.02);
    bx(0.6,1.35,0.42,white,x,DECK+0.08,z,0.03); bx(0.5,0.4,0.03,dark,x,DECK+0.85,z+0.215,0.005);
    bx(0.62,0.08,0.44,trim,x,DECK+1.43,z,0.01); bx(0.5,0.32,0.05,doorW,x,DECK+1.51,z,0.01);
    bx(0.1,0.25,0.12,dark,x+0.33,DECK+0.9,z+0.05,0.01);
    rod([x+0.38,DECK+0.95,z+0.08],[x+0.55,DECK+0.4,z+0.3],0.025,rubber,6); rod([x+0.55,DECK+0.4,z+0.3],[x+0.4,DECK+0.08,z+0.45],0.025,rubber,6);
    [-0.45,0.45].forEach(dx => { cy(0.07,0.9,yellowS,x+dx,DECK+0.08,z+0.35,8); cy(0.075,0.06,dark,x+dx,DECK+0.98,z+0.35,8); });
  }
  // davit (hoist) on the berth edge, team bands on the post
  {
    const x=4.5, z=0.85;
    bx(0.6,0.06,0.6,steel,x,DECK,z,0.01);
    for(const [dx,dz] of [[-0.22,-0.22],[0.22,-0.22],[-0.22,0.22],[0.22,0.22]]) cy(0.03,0.04,dark,x+dx,DECK+0.06,z+dz,6);
    cy(0.14,3.3,galv,x,DECK+0.06,z,12); cy(0.19,0.22,galv,x,DECK+3.3,z,12);
    cy(0.152,0.28,T,x,DECK+1.5,z,12); cy(0.152,0.28,T,x,DECK+2.35,z,12);
    rod([x,DECK+3.42,z],[x,DECK+3.85,z+2.85],0.09,galv,8);
    rod([x,DECK+2.6,z+0.12],[x,DECK+3.55,z+1.6],0.05,galv,6);
    cy(0.12,0.1,dark,x,DECK+3.7,z+2.85,10);
    bx(0.36,0.3,0.32,dark,x+0.25,DECK+1.0,z,0.02); add(cyl(0.11,0.11,0.3,10),steel,x+0.25,DECK+1.15,z+0.25).rotation.x=Math.PI/2;
    rod([x,DECK+3.7,z+2.85],[x,DECK+1.95,z+2.85],0.012,dark,4);
    bx(0.14,0.24,0.12,yellowS,x,DECK+1.72,z+2.85,0.02);
    const hk = add(new THREE.TorusGeometry(0.07,0.018,5,10,Math.PI*1.5), steel, x, DECK+1.66, z+2.85); hk.rotation.y=Math.PI/2;
  }

  // ================= FISH HOUSE DETAIL =================
  function wb(face,u,y0,w,h,dep,out,mat,bev=0.015){
    if(face==='pz'||face==='nz'){ const z=(face==='pz'?FZ1+out:FZ0-out); return bx(w,h,dep,mat,u,y0,z,bev); }
    const x=(face==='px'?FX1+out:FX0-out); return bx(dep,h,w,mat,x,y0,u,bev);
  }
  function win(face,u,y0,w,h){
    wb(face,u,y0-0.06,w+0.16,h+0.12,0.08,0.04,trim); wb(face,u,y0,w,h,0.03,0.085,glass,0.005);
    wb(face,u,y0,0.05,h,0.03,0.1,trim,0.005); wb(face,u,y0-0.13,w+0.3,0.06,0.18,0.09,trim,0.01);
  }
  function door(face,u,w,col){
    wb(face,u,DECK,w+0.16,2.2,0.08,0.04,trim); wb(face,u,DECK,w,2.12,0.04,0.08,col,0.01);
    wb(face,u,DECK+1.35,w*0.4,0.45,0.03,0.1,glass,0.005);
    wb(face,u+w*0.35,DECK+0.95,0.06,0.06,0.08,0.12,steel,0.005);
    // gooseneck light over the door
    wb(face,u,DECK+2.55,0.12,0.12,0.1,0.06,dark,0.01); wb(face,u,DECK+2.45,0.32,0.08,0.38,0.22,dark,0.01); wb(face,u,DECK+2.43,0.24,0.02,0.28,0.24,lamp,0.003);
  }
  const skipZ = u => (u>1.05&&u<4.35)||(u>4.85&&u<6.1);
  const skipN = u => [0.5,3.0,5.5].some(c => Math.abs(u-c)<0.75);
  for(let u=FX0+0.25; u<FX1-0.15; u+=0.38){ if(!skipZ(u)) wb('pz',u,DECK+0.25,0.06,WALL-0.3,0.04,0.02,stain,0.005); if(!skipN(u)) wb('nz',u,DECK+0.25,0.06,WALL-0.3,0.04,0.02,stain,0.005); }
  for(let u=FZ0+0.25; u<FZ1-0.15; u+=0.38){
    if(Math.abs(u+7.2)>0.75 && Math.abs(u+4.6)>0.6) wb('px',u,DECK+0.25,0.06,WALL-0.3,0.04,0.02,stain,0.005);
    if(Math.abs(u+6.0)>0.75) wb('nx',u,DECK+0.25,0.06,WALL-0.3,0.04,0.02,stain,0.005);
  }
  // kick plate + corner trims
  wb('pz',FXC,DECK,FX1-FX0,0.25,0.05,0.02,trim); wb('nz',FXC,DECK,FX1-FX0,0.25,0.05,0.02,trim);
  wb('px',FZC,DECK,FZ1-FZ0,0.25,0.05,0.02,trim); wb('nx',FZC,DECK,FZ1-FZ0,0.25,0.05,0.02,trim);
  for(const [x,z] of [[FX0,FZ0],[FX1,FZ0],[FX0,FZ1],[FX1,FZ1]]) bx(0.16,WALL,0.16,trim,x,DECK,z,0.01);
  // openings
  win('nz',0.5,3.3,1.2,1.0); win('nz',3.0,3.3,1.2,1.0); win('nz',5.5,3.3,1.2,1.0);
  win('px',-7.2,3.3,1.2,1.0); win('nx',-6.0,3.3,1.2,1.0);
  door('pz',5.475,0.95,trim); door('px',-4.6,0.95,trim);
  // roll-up door
  wb('pz',1.15,DECK,0.14,3.1,0.1,0.05,trim); wb('pz',4.25,DECK,0.14,3.1,0.1,0.05,trim); wb('pz',2.7,DECK+3.0,3.3,0.2,0.1,0.05,trim);
  wb('pz',2.7,DECK,3.0,3.0,0.05,0.03,doorW,0.005);
  for(let i=1;i<10;i++) wb('pz',2.7,DECK+0.3*i,3.0,0.025,0.02,0.065,stain,0.003);
  wb('pz',2.7,DECK+0.15,0.5,0.05,0.04,0.08,steel,0.005);
  [1.0,4.4].forEach(x => { cy(0.08,0.95,yellowS,x,DECK,FZ1+0.25,8); cy(0.085,0.05,dark,x,DECK+0.95,FZ1+0.25,8); });
  // team bands along both long walls
  for(let x=0.62; x<FX1-0.3; x+=1.5){ const w = Math.min(1.3, FX1-0.25-x); bx(w,0.42,0.06,T,x+w/2,DECK+3.55,FZ1+0.05,0.01); }
  for(let x=FX0+0.25; x<FX1-0.3; x+=1.5){ const w = Math.min(1.3, FX1-0.25-x); bx(w,0.42,0.06,T,x+w/2,DECK+3.55,FZ0-0.05,0.01); }
  // ice bin bump-out + chute over the boat's hold
  bx(1.8,2.1,1.0,siding,-0.4,DECK+2.3,-2.5,0.03); bx(1.95,0.1,1.12,trim,-0.4,DECK+4.4,-2.47,0.02);
  bx(1.3,0.42,0.06,T,-0.4,DECK+3.55,-1.97,0.01);
  for(const u of [-1.0,-0.4,0.2]) bx(0.05,2.0,0.04,stain,u,DECK+2.35,-1.98,0.005);
  [-1.1,0.3].forEach(x => rod([x,DECK+1.25,-2.95],[x,DECK+2.28,-2.1],0.04,steel,6));
  const CA=[-0.4,DECK+2.85,-2.0], CB=[-0.4,DECK+1.15,4.4];
  beam(CA, CB, 0.55, 0.36, stain, R, 0.02);
  beam([CA[0],CA[1]+0.2,CA[2]], [CB[0],CB[1]+0.2,CB[2]], 0.6, 0.05, galv, R, 0.01);
  { const tz=(1.0-CA[2])/(CB[2]-CA[2]), yy = CA[1]+(CB[1]-CA[1])*tz; cy(0.07, yy-0.2-DECK, galv, -0.4, DECK, 1.0, 8); bx(0.7,0.08,0.12,galv,-0.4,yy-0.24,1.0,0.01); bx(0.4,0.04,0.4,steel,-0.4,DECK,1.0,0.01); }
  add(cyl(0.22,0.26,0.75,10), M(0x3c4540), -0.4, DECK+0.6, 4.4);
  // gutters + downspouts
  [[FZ1,1],[FZ0,-1]].forEach(([zw,s]) => {
    const zg = zw + s*0.4, zp = zw + s*0.07;
    bx(FX1-FX0+0.7, 0.14, 0.16, galv, FXC, EAVE-0.32, zg, 0.02);
    [FX0+0.3, FX1-0.3].forEach(x => { rod([x,EAVE-0.3,zg],[x,EAVE-0.75,zp],0.05,galv,6); rod([x,EAVE-0.75,zp],[x,DECK+0.2,zp],0.05,galv,6); rod([x,DECK+0.2,zp],[x,DECK+0.05,zp+s*0.28],0.05,galv,6); });
  });
  // roof: two standing-seam slabs, ridge cap, team band on each slope
  {
    const a = Math.atan2(RIDGE-EAVE, 3.0), L = 3.42/Math.cos(a), RW = FX1-FX0+0.7;
    [1,-1].forEach(s => {
      const g = group(FXC, RIDGE + 0.06 - Math.sin(a)*L/2, FZC + s*Math.cos(a)*L/2); g.rotation.x = s*a;
      bx(RW, 0.1, L, roofM, 0, -0.05, 0, 0.02, g);
      for(let x=-RW/2+0.2; x<RW/2; x+=0.45) bx(0.04, 0.05, L-0.04, galv, x, 0.04, 0, 0.005, g);
      for(let x=-RW/2+0.35, i=0; x<RW/2-0.3; x+=1.55, i++){ const w=Math.min(1.35, RW/2-0.3-x); bx(w, 0.06, 0.55, T, x+w/2, 0.05, -s*(L/2-0.85), 0.01, g); }
      bx(RW, 0.12, 0.08, trim, 0, -0.1, s*(L/2), 0.01, g);
    });
    bx(RW, 0.12, 0.5, galv, FXC, RIDGE+0.02, FZC, 0.03);
    bx(1.6, 0.25, 0.4, galv, FXC+1.5, RIDGE+0.08, FZC, 0.03);
    // pipe vents on the back slope
    [[0.6,-7.8],[4.4,-8.0]].forEach(([x,z]) => { const y = RIDGE - Math.tan(a)*Math.abs(z-FZC) + 0.02; cy(0.06,0.4,dark,x,y-0.05,z,8); cy(0.09,0.05,dark,x,y+0.35,z,8); });
  }
  // gable-end sign blank on the seaward end
  wb('nx',-6.0,EAVE-0.15,3.2,0.8,0.06,0.04,trim); wb('nx',-6.0,EAVE-0.08,3.0,0.66,0.04,0.08,doorW,0.01);
  [0.18,0.36].forEach((dy,i) => wb('nx',-6.0+(i?0.3:0),EAVE+dy-0.08+0.12,2.2-i*0.9,0.1,0.02,0.1,dark,0.003));
  // refrigeration condensing unit on a stand at the seaward end
  { const x=FX0-0.75, z=-4.2;
    for(const [dx,dz] of [[-0.45,-0.5],[0.45,-0.5],[-0.45,0.5],[0.45,0.5]]) bx(0.06,0.5,0.06,steel,x+dx,DECK,z+dz,0.005);
    bx(1.1,0.08,1.2,steel,x,DECK+0.5,z,0.01); bx(1.0,0.9,1.1,galv,x,DECK+0.58,z,0.03);
    [-0.27,0.27].forEach(dz => { cy(0.22,0.04,dark,x,DECK+1.48,z+dz,12); cy(0.06,0.06,steel,x,DECK+1.5,z+dz,8); });
    for(let i=0;i<5;i++) bx(0.02,0.6,1.0,dark,x-0.51,DECK+0.72,z,0.003);
    rod([x+0.5,DECK+0.9,z-0.3],[FX0,DECK+0.9,z-0.3],0.035,steel,6); rod([x+0.5,DECK+0.75,z-0.1],[FX0,DECK+0.75,z-0.1],0.025,dark,6);
  }
  // lobster buoys hung on the seaward wall
  rod([FX0-0.08,DECK+2.9,-8.6],[FX0-0.08,DECK+2.9,-7.0],0.03,steel,6);
  [-8.6,-7.0].forEach(z => bx(0.1,0.1,0.06,steel,FX0-0.04,DECK+2.85,z,0.005));
  { const bc = [[white,dark],[paint(0x2b2b2b),white],[paint(0x8a6a3a),white],[white,trim],[paint(0xb9b2a2),paint(0x5a3b2b)]];
    for(let i=0;i<7;i++){ const z=-8.45+i*0.24, c=bc[i%bc.length];
      rod([FX0-0.1,DECK+2.88,z],[FX0-0.12,DECK+2.6,z],0.008,ropeM,4);
      add(cyl(0.1,0.12,0.36,10),c[0],FX0-0.12,DECK+2.4,z); cy(0.121,0.08,c[1],FX0-0.12,DECK+2.35,z,10);
      cy(0.02,0.45,woodDk,FX0-0.12,DECK+1.98,z,5);
    } }
  // service entrance (weatherhead + meter) on the shore end
  { const x=FX1+0.06, z=-5.6; rod([x,DECK+1.3,z],[x,EAVE+0.25,z],0.04,galv,6); add(cyl(0.07,0.05,0.1,8),dark,x,EAVE+0.3,z);
    bx(0.12,0.45,0.3,galv,FX1+0.06,DECK+1.1,z,0.01); cy(0.08,0.05,glass,FX1+0.13,DECK+1.3,z,8).rotation.z=Math.PI/2; }
  // ================= BOAT DETAIL (boat-local coords, bow toward -X, starboard = -Z toward the pier) =================
  const BXo = -2, BZo = 4.8, bw = (x,y,z) => [x+BXo, y, z+BZo];
  function beamX(a,b,w,h,mat,p,ext=0.03){ const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]], L=Math.hypot(...d), k=ext/L;
    return beam([a[0]-d[0]*k,a[1]-d[1]*k,a[2]-d[2]*k],[b[0]+d[0]*k,b[1]+d[1]*k,b[2]+d[2]*k],w,h,mat,p,0.01); }
  const bulH = x => 0.72 + Math.max(0, (-x-5)*0.07);
  {
    const xs=[]; for(let x=-8.45; x<8.9; x+=0.62) xs.push(x); xs.push(8.94);
    [1,-1].forEach(s => {
      for(let i=0;i<xs.length-1;i++){
        const A=lerpSt(xs[i]), Q=lerpSt(xs[i+1]), ha=bulH(xs[i]), hb=bulH(xs[i+1]), h=(ha+hb)/2;
        beamX([xs[i],A[2]+h/2-0.04,s*(A[1]-0.04)],[xs[i+1],Q[2]+h/2-0.04,s*(Q[1]-0.04)],0.08,h,hullTop,BG);
        beamX([xs[i],A[2]+ha-0.02,s*(A[1]-0.05)],[xs[i+1],Q[2]+hb-0.02,s*(Q[1]-0.05)],0.17,0.07,white,BG);
        beamX([xs[i],A[2]-0.42,s*(A[1]*0.99+0.03)],[xs[i+1],Q[2]-0.42,s*(Q[1]*0.99+0.03)],0.1,0.12,white,BG,0.02);
        if(i%3===1 && xs[i]>-6){ const m=(xs[i]+xs[i+1])/2, M2=lerpSt(m); bx(0.38,0.15,0.03,dark,m,M2[2]+0.02,s*(M2[1]+0.005),0.003,BG); }
      }
    });
    bx(0.08,0.72,4.8,hullTop,8.94,1.6,0,0.01,BG); bx(0.17,0.07,4.9,white,8.94,2.3,0,0.01,BG);
  }
  // wheelhouse: cabin + raised bridge
  frustum([[-6.7,-1.75],[-1.9,-1.75],[-1.9,1.75],[-6.7,1.75]], [[-6.4,-1.65],[-1.9,-1.65],[-1.9,1.65],[-6.4,1.65]], 1.7, 4.0, white, BG);
  frustum([[-5.7,-1.55],[-2.6,-1.55],[-2.6,1.55],[-5.7,1.55]], [[-6.0,-1.55],[-2.6,-1.55],[-2.6,1.55],[-6.0,1.55]], 3.98, 5.85, white, BG);
  bx(3.95,0.12,3.5,white,-4.25,5.84,0,0.03,BG); bx(0.4,0.07,3.45,white,-6.2,5.8,0,0.01,BG);
  bx(4.9,0.1,3.55,white,-4.3,3.97,0,0.02,BG);
  // windows
  [-1.0,0,1.0].forEach(z => { const w = add(box(0.05,1.0,0.86,0.01), glass, -5.89, 5.05, z, BG); w.rotation.z = 0.16; });
  [1,-1].forEach(s => {
    [-4.95,-3.55].forEach(x => bx(1.0,0.8,0.04,glass,x,4.65,s*1.565,0.005,BG));
    [-5.75,-4.55].forEach(x => { const r=add(cyl(0.19,0.19,0.06,12),dark,x,3.15,s*1.685,BG); r.rotation.x=Math.PI/2; const g=add(cyl(0.14,0.14,0.07,12),glass,x,3.15,s*1.69,BG); g.rotation.x=Math.PI/2; });
    bx(0.9,1.85,0.05,dark,-3.0,2.0,s*1.69,0.005,BG); bx(0.8,1.75,0.05,white,-3.0,2.04,s*1.71,0.01,BG); bx(0.4,0.4,0.03,glass,-3.0,3.05,s*1.74,0.005,BG);
    bx(0.06,0.08,0.06,steel,-2.7,2.85,s*1.75,0.005,BG);
    // nav light with screen board
    bx(0.6,0.3,0.05,dark,-5.3,4.85,s*1.585,0.005,BG); bx(0.16,0.16,0.1,s>0?M(0xc0392b,{emissive:new THREE.Color(0x601c14)}):M(0x2fae5a,{emissive:new THREE.Color(0x165c2c)}),-5.45,4.92,s*1.64,0.01,BG);
    // life ring on the cabin side
    const lr = add(new THREE.TorusGeometry(0.28,0.07,6,14), white, -4.0, 2.9, s*1.74, BG); bx(0.06,0.12,0.06,steel,-4.0,3.17,s*1.71,0.005,BG);
  });
  [0.6,-0.6].forEach(z => bx(0.04,0.7,0.85,glass,-2.58,4.6,z,0.005,BG));
  // roof gear: railing, radar, light mast, antennas, searchlight, life raft
  for(const [x,z] of [[-6.05,-1.6],[-6.05,1.6],[-4.25,-1.6],[-4.25,1.6],[-2.45,-1.6],[-2.45,1.6]]) cy(0.025,0.45,galv,x,5.96,z,5,BG);
  [1.6,-1.6].forEach(z => rod([-6.05,6.4,z],[-2.45,6.4,z],0.025,galv,5,BG)); rod([-2.45,6.4,-1.6],[-2.45,6.4,1.6],0.025,galv,5,BG);
  bx(0.5,0.4,0.45,white,-3.2,5.96,0,0.03,BG); bx(0.3,0.1,0.3,dark,-3.2,6.36,0,0.01,BG);
  { const sc = bx(0.22,0.14,2.1,white,-3.2,6.46,0,0.03,BG); sc.rotation.y = 0.5; }
  cy(0.06,1.9,white,-4.9,5.96,0,8,BG); bx(0.1,0.1,1.2,white,-4.9,7.3,0,0.01,BG);
  [[-4.9,7.86,0],[-4.9,7.42,0.5],[-4.9,7.42,-0.5]].forEach(([x,y,z]) => bx(0.14,0.16,0.14,lamp,x,y,z,0.02,BG));
  bx(0.3,0.12,0.12,steel,-4.75,7.1,0,0.01,BG); add(cyl(0.02,0.08,0.22,8),steel,-4.55,7.16,0,BG).rotation.z=Math.PI/2;
  [[-2.75,1.2],[-2.75,-1.2],[-5.6,-1.25]].forEach(([x,z],i) => { cy(0.05,0.14,dark,x,5.96,z,6,BG); cy(0.016,2.6+i*0.4,lamp,x,6.08,z,4,BG); });
  cy(0.08,0.25,dark,-5.6,5.96,1.0,8,BG); add(cyl(0.12,0.12,0.24,10),galv,-5.66,6.28,1.0,BG).rotation.z=Math.PI/2; add(cyl(0.1,0.1,0.02,10),lamp,-5.79,6.28,1.0,BG).rotation.z=Math.PI/2;
  bx(0.9,0.12,0.5,steel,-5.0,5.96,-1.0,0.01,BG); add(cyl(0.22,0.22,0.85,12),white,-5.0,6.3,-1.0,BG).rotation.z=Math.PI/2;
  [-5.3,-4.7].forEach(x => bx(0.06,0.24,0.52,steel,x,6.06,-1.0,0.005,BG));
  // stack + roof ladder behind the bridge
  cy(0.17,2.7,dark,-2.25,4.0,1.15,10,BG); cy(0.21,0.12,dark,-2.25,6.7,1.15,10,BG); cy(0.19,0.3,steel,-2.25,4.0,1.15,10,BG);
  [-0.35,0.35].forEach(z => rod([-1.84,1.85,z],[-1.84,4.45,z],0.025,galv,5,BG));
  for(let y=2.15;y<4.2;y+=0.3) rod([-1.84,y,-0.35],[-1.84,y,0.35],0.02,galv,4,BG);
  // main mast with crosstree, legs and lights
  const MX = -1.15, MT = 10.2;
  cy(0.13, MT-1.8, white, MX, 1.8, 0, 10, BG); cy(0.09,0.1,dark,MX,MT,0,8,BG);
  bx(0.12,0.12,1.7,white,MX,8.4,0,0.01,BG); [0.8,-0.8].forEach(z => bx(0.14,0.16,0.14,lamp,MX,8.52,z,0.02,BG));
  bx(0.14,0.18,0.14,lamp,MX-0.13,9.2,0,0.02,BG); cy(0.015,1.4,lamp,MX,MT+0.1,0,4,BG);
  [1.35,-1.35].forEach(z => rod([MX,1.85,z],[MX,6.4,0],0.07,white,6,BG));
  // outrigger booms raised in a V, with stays and stabiliser birds
  [1,-1].forEach(s => {
    const pv=[MX,2.62,s*2.45], tip=[MX,10.0,s*4.2];
    bx(0.36,0.34,0.3,dark,MX,2.3,s*2.45,0.02,BG); cy(0.06,0.42,steel,MX,2.5,s*2.45,8,BG).rotation.x=Math.PI/2;
    rod(pv, tip, 0.09, galv, 8, BG); cy(0.12,0.16,dark,tip[0],tip[1]-0.05,tip[2],8,BG);
    rod([MX,MT-0.05,0], tip, 0.018, dark, 4, BG);
    rod(tip, [7.9,5.25,s*2.05], 0.015, dark, 4, BG);
    rod([MX,tip[1]-0.05,tip[2]],[MX,7.9,tip[2]],0.02,steel,4,BG);
    bx(0.7,0.06,0.42,steel,MX,7.75,tip[2],0.01,BG); bx(0.06,0.4,0.42,steel,MX+0.3,7.55,tip[2],0.01,BG);
  });
  rod([MX,MT-0.1,0],[-8.75,3.35,0],0.018,dark,4,BG);
  // trawl winch
  bx(1.1,0.2,2.3,dark,-0.15,1.8,0,0.02,BG);
  [-1.1,0,1.1].forEach(z => bx(0.9,0.85,0.12,hullTop,-0.15,1.98,z,0.02,BG));
  [0.55,-0.55].forEach(z => { const d=add(cyl(0.36,0.36,0.9,14),steel,-0.15,2.5,z,BG); d.rotation.x=Math.PI/2; [0.47,-0.47].forEach(o => { const f=add(cyl(0.46,0.46,0.05,14),dark,-0.15,2.5,z+o*0.98,BG); f.rotation.x=Math.PI/2; }); });
  bx(0.5,0.45,0.5,trim,-0.85,1.98,1.4,0.02,BG); rod([-0.85,2.3,1.15],[-0.3,2.5,1.15],0.05,steel,6,BG);
  // fish-hold hatch under the ice chute
  bx(1.6,0.45,1.6,white,1.6,1.7,0,0.03,BG); bx(1.42,0.08,1.42,hullTop,1.6,2.15,0,0.02,BG);
  for(const [dx,dz] of [[0.8,0],[-0.8,0],[0,0.8],[0,-0.8]]) bx(0.1,0.1,0.1,steel,1.6+dx,2.0,dz,0.005,BG);
  // net drum on stands
  [1.55,-1.55].forEach(z => { bx(0.55,1.2,0.22,hullTop,4.6,1.64,z,0.02,BG); const h=add(cyl(0.15,0.15,0.2,10),steel,4.6,2.84,z*1.08,BG); h.rotation.x=Math.PI/2; });
  { const d=add(cyl(0.6,0.6,2.7,16),paint(0x3a4936),4.6,2.84,0,BG); d.rotation.x=Math.PI/2;
    [1.36,-1.36].forEach(z => { const f=add(cyl(0.95,0.95,0.07,18),steel,4.6,2.84,z,BG); f.rotation.x=Math.PI/2; });
    for(let i=0;i<5;i++){ const t=add(new THREE.TorusGeometry(0.6,0.035,4,16),paint(0x2c3829),4.6,2.84,-1.1+i*0.55,BG); }
    [-0.7,0.1,0.8].forEach((z,i) => { const f=add(new THREE.SphereGeometry(0.13,8,6),white,4.6+(i-1)*0.25,3.42,z,BG); });
  }
  // stern gantry with blocks, trawl doors on the quarters
  [2.0,-2.0].forEach(z => { rod([8.35,1.6,z],[7.95,5.3,z],0.13,white,8,BG); cy(0.2,0.08,dark,8.35,1.6,z,10,BG); });
  bx(0.32,0.34,4.4,white,7.95,5.15,0,0.03,BG);
  [0.9,-0.9].forEach(z => { bx(0.18,0.2,0.12,dark,7.95,4.9,z,0.01,BG); const sh=add(cyl(0.2,0.2,0.08,12),steel,7.95,4.7,z,BG); sh.rotation.x=Math.PI/2; });
  [1,-1].forEach(s => { rod([8.05,4.4,s*2.1],[8.05,3.75,s*2.5],0.02,steel,4,BG); bx(1.6,1.05,0.12,rust,8.1,2.7,s*2.55,0.03,BG); bx(1.5,0.08,0.16,dark,8.1,2.7,s*2.55,0.01,BG); });
  // foredeck: windlass, bitts, anchor
  bx(0.7,0.35,0.9,hullTop,-7.0,2.3,0,0.02,BG); { const g=add(cyl(0.2,0.2,1.1,12),steel,-7.0,2.78,0,BG); g.rotation.x=Math.PI/2; }
  rod([-7.25,2.75,0.2],[-8.45,2.75,0.3],0.035,dark,5,BG);
  [0.45,-0.45].forEach(z => { cy(0.1,0.42,steel,-7.75,2.4,z,8,BG); cy(0.13,0.04,steel,-7.75,2.82,z,8,BG); });
  bx(0.12,0.75,0.5,dark,-8.62,1.95,0.32,0.02,BG); bx(0.09,0.14,0.75,dark,-8.65,1.95,0.32,0.01,BG);
  // deck gear: tote stacks, rope coil, cleats, hose
  for(let i=0;i<3;i++){ bx(0.6,0.38,0.95,toteW,2.95,1.67+i*0.38,-1.85,0.03,BG); bx(0.64,0.04,0.99,toteW,2.95,2.02+i*0.38,-1.85,0.01,BG); }
  for(let i=0;i<2;i++){ bx(0.6,0.38,0.95,toteG,2.95,1.67+i*0.38,1.85,0.03,BG); bx(0.64,0.04,0.99,toteG,2.95,2.02+i*0.38,1.85,0.01,BG); }
  for(let i=0;i<3;i++) add(new THREE.TorusGeometry(0.32-i*0.03,0.06,5,14),ropeM,6.5,1.72+i*0.1,1.2,BG).rotation.x=Math.PI/2;
  [[6.8,-2.3],[-4.9,-2.15],[-7.6,-1.35],[6.8,2.3],[-4.9,2.15]].forEach(([x,z]) => cleat(x,z,BG,lerpSt(x)[2]));
  rod([0.9,1.8,-2.2],[3.6,1.8,-2.3],0.035,trim,5,BG);
  // tyre fenders over the starboard (pier) side
  [-6.1,-3.6,-1.1,1.4,3.9,6.4].forEach(x => { const S=lerpSt(x), zz=-(S[1]*0.985+0.12), h=bulH(x);
    add(new THREE.TorusGeometry(0.3,0.11,6,12),rubber,x,1.2,zz,BG);
    rod([x,S[2]+h-0.02,-(S[1]-0.05)],[x,1.5,zz],0.012,ropeM,4,BG); });
  // mooring lines from the boat to the pier bollards
  const L1 = (a,b) => rod(a,b,0.025,ropeM,5);
  { const A=lerpSt(-7.8); L1(bw(-7.8,A[2]+bulH(-7.8),-(A[1]-0.05)), [-12.5,DECK+0.42,0.95]); }
  { const A=lerpSt(8.7); L1(bw(8.7,A[2]+0.7,-(A[1]-0.05)), [8.6,DECK+0.42,0.95]); }
  { const A=lerpSt(-2.0); L1(bw(-2.0,A[2]+0.7,-(A[1]-0.05)), [-7.8,DECK+0.42,0.95]); }
  { const A=lerpSt(3.0); L1(bw(3.0,A[2]+0.7,-(A[1]-0.05)), [-3.0,DECK+0.42,0.95]); }
  { const A=lerpSt(5.2); L1(bw(5.2,A[2]+0.7,-(A[1]-0.05)), [2.0,DECK+0.42,0.95]); }
  // ripples where the hull meets the water
  [[-8.6,0.4,1.2,0.4],[-8.6,-0.4,1.2,-0.4]].forEach(([x,z,l,a]) => { const r=bx(l,0.012,0.14,ripple,x+BXo-0.4,WT,z+BZo+a*0.8,0); r.rotation.y=a*1.3; });
  for(let i=0;i<7;i++){ const x=-6+i*2.2+BXo, z=BZo+2.95+rnd()*0.5; bx(1.2+rnd(),0.012,0.12,ripple,x,WT,z,0); }
  // ================= PROPS =================
  function trap(x,y,z,ry,col){ const g=group(x,y,z); g.rotation.y=ry;
    bx(1.15,0.38,0.52,col,0,0.04,0,0.02,g);
    bx(1.17,0.05,0.06,woodDk,0,0,-0.2,0.005,g); bx(1.17,0.05,0.06,woodDk,0,0,0.2,0.005,g);
    bx(0.05,0.4,0.54,trapBand,0.12,0.03,0,0.005,g); bx(0.05,0.4,0.54,trapBand,-0.45,0.03,0,0.005,g);
    bx(0.36,0.02,0.3,trapBand,-0.17,0.42,0,0.003,g);
    return g; }
  function buoy(x,y,z,c1,c2,lie){ const g=group(x,y,z); if(lie) g.rotation.z=Math.PI/2;
    add(cyl(0.1,0.12,0.34,10),c1,0,0.17,0,g); cy(0.122,0.07,c2,0,0.08,0,10,g); cy(0.02,0.62,woodDk,0,-0.05,0,5,g); }
  const bcol = [[white,dark],[paint(0x2b2b2b),white],[paint(0x8a6a3a),white],[white,trim],[paint(0xb9b2a2),paint(0x5a3b2b)]];
  function trapField(xs, zs, maxH, base, skip){
    xs.forEach(x => zs.forEach(z => {
      if(rnd() < skip) return;
      const n = 1 + Math.floor(rnd()*maxH), col = rnd()<0.75 ? trapG : (rnd()<0.6 ? trapK : trapR);
      for(let i=0;i<n;i++) trap(x + (rnd()-0.5)*0.06, base + i*0.44, z, (rnd()-0.5)*0.05, col);
      if(rnd()<0.35){ const c=bcol[Math.floor(rnd()*bcol.length)]; buoy(x+0.2, base+n*0.44+0.16, z, c[0], c[1], true); }
    }));
  }
  trapField([-13.85,-12.6,-11.35,-10.1,-8.85], [-8.65,-8.1,-7.55,-6.4,-5.85,-5.3,-4.2,-3.65], 5, DECK, 0.06);
  trapField([10.95,12.2,13.45], [4.2,4.75,5.3,6.6,7.15,7.7,8.9,9.45], 4, DECK, 0.15);

  function pallet(x,y,z,ry=0,p=R){ const g=group(x,y,z,p); g.rotation.y=ry;
    [-0.45,0,0.45].forEach(zz => bx(1.2,0.1,0.1,woodB,0,0,zz,0.01,g));
    for(let i=0;i<5;i++) bx(0.14,0.03,1.0,woodC,-0.5+i*0.25,0.1,0,0.005,g);
    return g; }
  function tote(x,y,z,col,p=R,ry=0,fish){ const g=group(x,y,z,p); g.rotation.y=ry;
    bx(0.56,0.36,0.92,col,0,0,0,0.03,g); bx(0.6,0.04,0.96,col,0,0.33,0,0.01,g);
    if(fish){ bx(0.48,0.02,0.84,white,0,0.355,0,0.005,g); for(let k=0;k<3;k++){ const f=bx(0.34,0.05,0.09,M(0xa9b0ae,{roughness:0.4}),(k-1)*0.13,0.37,(k-1)*0.2,0.02,g); f.rotation.y=0.3*k; } }
    return g; }
  function toteStack(x,z,layers,col,ry=0){ const g=pallet(x,DECK,z,ry); for(let l=0;l<layers;l++) [-0.29,0.29].forEach(dx => tote(dx,0.13+l*0.37,0,col,g)); return g; }
  toteStack(1.8,-1.6,3,toteW); toteStack(3.2,-1.6,2,toteG); toteStack(7.3,-6.8,3,toteW,Math.PI/2); toteStack(7.3,-8.4,2,toteO,Math.PI/2);
  tote(0.25,DECK,-1.4,toteW,R,0.2,true); tote(-0.6,DECK,-1.2,toteO,R,-0.1,true);
  // rope coils on the pier
  [[-11.6,0.0],[-4.4,0.5],[0.9,0.55],[7.9,0.6],[-6.9,-2.4]].forEach(([x,z],i) => { const c = i%2?ropeG:ropeM;
    for(let k=0;k<3;k++) add(new THREE.TorusGeometry(0.36-k*0.04,0.065,5,14),c,x,DECK+0.065+k*0.11,z).rotation.x=Math.PI/2; });
  // bait barrels and a chest freezer on the apron
  [[7.6,-2.1],[8.25,-2.1],[7.6,-1.45]].forEach(([x,z]) => { cy(0.29,0.88,paint(0xcfd0c9),x,DECK,z,12); cy(0.3,0.05,paint(0xb4b5ae),x,DECK+0.86,z,12); cy(0.3,0.04,paint(0xb4b5ae),x,DECK+0.3,z,12); });
  { const x=8.9, z=-6.0; bx(0.8,0.9,1.8,white,x,DECK,z,0.04); bx(0.84,0.08,1.84,doorW,x,DECK+0.9,z,0.02); bx(0.05,0.05,0.4,dark,x+0.44,DECK+0.82,z,0.005); bx(0.04,0.15,0.3,dark,x+0.41,DECK+0.4,z-0.6,0.005); }
  // forklift on the apron
  { const g=group(8.6,DECK,-0.4); g.rotation.y=Math.PI; const fk=paint(0x6c7275);
    [[0.55,0.55,0.3],[0.55,-0.55,0.3],[-0.6,0.5,0.24],[-0.6,-0.5,0.24]].forEach(([x,z,r]) => { const w=add(cyl(r,r,0.22,12),rubber,x,r,z,g); w.rotation.x=Math.PI/2; const h=add(cyl(r*0.5,r*0.5,0.24,8),steel,x,r,z,g); h.rotation.x=Math.PI/2; });
    bx(1.6,0.55,1.0,fk,0,0.25,0,0.04,g); bx(0.5,0.55,1.0,dark,-0.6,0.75,0,0.04,g);
    bx(0.4,0.35,0.5,dark,-0.15,0.8,0,0.03,g); bx(0.08,0.4,0.45,dark,-0.35,1.12,0,0.02,g);
    rod([0.25,0.8,0],[0.4,1.25,0],0.025,dark,5,g); add(new THREE.TorusGeometry(0.15,0.02,5,12),dark,0.4,1.27,0,g).rotation.x=Math.PI/2;
    for(const [x,z] of [[0.5,0.45],[0.5,-0.45],[-0.55,0.45],[-0.55,-0.45]]) rod([x,0.8,z],[x*0.9,2.05,z],0.03,dark,5,g);
    bx(1.2,0.06,1.0,dark,0,2.05,0,0.01,g);
    [0.3,-0.3].forEach(z => bx(0.1,2.2,0.1,steel,0.86,0.15,z,0.01,g)); bx(0.08,0.12,0.75,steel,0.86,2.2,0,0.01,g);
    bx(0.1,0.5,0.9,steel,0.95,0.12,0,0.01,g);
    [0.25,-0.25].forEach(z => bx(1.1,0.04,0.11,steel,1.55,0.12,z,0.005,g));
    bx(0.05,0.12,0.2,lamp,0.82,1.9,0.42,0.01,g); bx(0.05,0.12,0.2,lamp,0.82,1.9,-0.42,0.01,g);
  }
  // life-ring stations and shore-power pedestals on the berth
  [[-9.4,1.05],[7.6,1.05]].forEach(([x,z]) => { bx(0.1,1.4,0.1,woodDk,x,DECK,z,0.01); bx(0.5,0.08,0.06,woodDk,x,DECK+1.15,z+0.07,0.005); add(new THREE.TorusGeometry(0.28,0.07,6,14),white,x,DECK+0.95,z+0.14).rotation.y=0; });
  [[-9.0,0.55],[6.9,0.55]].forEach(([x,z]) => { bx(0.35,0.06,0.3,steel,x,DECK,z,0.01); bx(0.25,1.1,0.22,galv,x,DECK+0.06,z,0.02); bx(0.3,0.1,0.27,lamp,x,DECK+1.16,z,0.01); bx(0.2,0.3,0.03,dark,x,DECK+0.7,z+0.12,0.005); });
  rod([6.9,DECK+0.75,0.68],[6.9,DECK+0.3,1.4],0.03,dark,5); { const A=lerpSt(8.4); rod([6.9,DECK+0.3,1.4], bw(8.4,A[2]+0.6,-(A[1]-0.05)), 0.03, dark, 5); }
  // hanging scale at the roll-up door
  rod([2.7,DECK+3.35,FZ1+0.02],[2.7,DECK+3.35,FZ1+0.9],0.05,steel,6); bx(0.12,0.3,0.12,steel,2.7,DECK+3.2,FZ1+0.05,0.01);
  rod([2.7,DECK+3.35,FZ1+0.9],[2.7,DECK+2.85,FZ1+0.9],0.012,dark,4); add(cyl(0.12,0.12,0.06,12),white,2.7,DECK+2.75,FZ1+0.9).rotation.x=Math.PI/2; cy(0.13,0.04,steel,2.7,DECK+2.62,FZ1+0.9,10);
  // hose reel on the shore end
  { const x=FX1+0.25, z=-6.7; bx(0.08,0.8,0.08,steel,x,DECK,z-0.3,0.005); bx(0.08,0.8,0.08,steel,x,DECK,z+0.3,0.005);
    const d=add(cyl(0.3,0.3,0.45,12),paint(0x3e5a3c),x,DECK+0.6,z); d.rotation.x=Math.PI/2; rod([x,DECK+0.6,z-0.3],[x,DECK+0.6,z+0.3],0.03,steel,5); rod([FX1,DECK+0.65,z],[x-0.1,DECK+0.65,z],0.03,steel,5); }

  // ================= SHORE STRIP =================
  { const x0=12.8, z0=-6.4, g=group(x0,DECK,z0); g.rotation.y=Math.PI/2;
    for(const [wx,wz] of [[1.75,0.84],[1.75,-0.84],[-1.75,0.84],[-1.75,-0.84]]){ const t=add(cyl(0.4,0.4,0.28,14),rubber,wx,0.4,wz,g); t.rotation.x=Math.PI/2; const h=add(cyl(0.22,0.22,0.3,10),chrome,wx,0.4,wz,g); h.rotation.x=Math.PI/2; bx(1.05,0.12,0.12,dark,wx,0.8,Math.sign(wz)*1.0,0.02,g); }
    bx(5.8,0.62,1.98,truckM,0,0.52,0,0.05,g); bx(1.65,0.24,1.92,truckM,2.0,1.1,0,0.05,g);
    frustum([[-0.6,-0.97],[1.2,-0.97],[1.2,0.97],[-0.6,0.97]],[[-0.5,-0.86],[0.55,-0.86],[0.55,0.86],[-0.5,0.86]],1.12,1.92,truckM,g);
    [0.95,-0.95].forEach(zz => bx(2.25,0.45,0.08,truckM,-1.82,1.12,zz,0.02,g)); bx(0.08,0.45,1.98,truckM,-2.88,1.12,0,0.02,g);
    bx(2.2,0.03,1.8,dark,-1.82,1.13,0,0.005,g);
    { const w=add(box(0.04,0.72,1.62,0.01),glass,0.9,1.52,0,g); w.rotation.z=0.68; }
    [1,-1].forEach(s => { [-0.22,0.38].forEach(x => { const w=add(box(0.5,0.42,0.03,0.005),glass,x,1.55,s*0.925,g); w.rotation.x=-s*0.13; });
      bx(0.03,0.62,0.02,dark,0.05,0.55,s*0.995,0.003,g); bx(0.03,0.62,0.02,dark,1.0,0.55,s*0.995,0.003,g); bx(0.16,0.04,0.03,dark,0.75,0.95,s*1.0,0.003,g); bx(0.16,0.04,0.03,dark,-0.25,0.95,s*1.0,0.003,g);
      rod([0.95,1.32,s*0.98],[1.0,1.32,s*1.12],0.02,dark,4,g); bx(0.06,0.18,0.14,dark,1.0,1.24,s*1.18,0.01,g);
      bx(1.8,0.06,0.18,dark,0.35,0.5,s*1.02,0.01,g); bx(0.05,0.3,0.12,mats.red,-2.93,1.18,s*0.88,0.01,g); bx(0.05,0.13,0.32,lamp,2.84,0.98,s*0.66,0.01,g); });
    bx(0.03,0.4,1.4,glass,-0.53,1.35,0,0.005,g);
    bx(0.06,0.38,1.3,dark,2.82,0.62,0,0.01,g); bx(0.22,0.2,2.0,chrome,2.9,0.38,0,0.03,g); bx(0.2,0.2,2.0,dark,-2.95,0.38,0,0.03,g); bx(0.03,0.15,0.3,white,-3.06,0.4,0,0.005,g);
  }
  bx(1.8,0.12,0.2,concDk,12.8,DECK,-9.05,0.02);
  // dumpster
  { const x=14.85, z=8.6; frustum([[x-0.7,z-1.0],[x+0.7,z-1.0],[x+0.7,z+1.0],[x-0.7,z+1.0]],[[x-0.7,z-1.0],[x+0.85,z-1.0],[x+0.85,z+1.0],[x-0.7,z+1.0]],DECK+0.12,DECK+1.25,trim);
    [z-0.5,z+0.5].forEach(zz => { const l=bx(1.6,0.06,0.98,dark,x+0.08,DECK+1.27,zz,0.01); l.rotation.z=-0.06; });
    [z-1.03,z+1.03].forEach(zz => bx(0.5,0.25,0.06,dark,x,DECK+0.6,zz,0.01));
    for(const [dx,dz] of [[-0.55,-0.85],[0.55,-0.85],[-0.55,0.85],[0.55,0.85]]) cy(0.06,0.12,dark,x+dx,DECK,z+dz,8);
  }
  // chain-link fence with an open gate along the street edge
  { const FXL = 15.85;
    const runs = [[-9.9,-0.6],[3.6,9.9]];
    runs.forEach(([a,b]) => {
      const n = Math.ceil((b-a)/2.4); for(let i=0;i<=n;i++){ const z=a+(b-a)*i/n; cy(0.045,1.85,galv,FXL,DECK,z,8); cy(0.055,0.05,galv,FXL,DECK+1.85,z,8); }
      rod([FXL,DECK+1.82,a],[FXL,DECK+1.82,b],0.025,galv,5); rod([FXL,DECK+0.1,a],[FXL,DECK+0.1,b],0.012,galv,4);
      for(let z=a+0.3; z<b-0.1; z+=0.3) rod([FXL,DECK+0.1,z],[FXL,DECK+1.82,z],0.007,galv,3);
      [0.65,1.25].forEach(y => rod([FXL,DECK+y,a],[FXL,DECK+y,b],0.007,galv,3));
    });
    cy(0.06,1.95,galv,FXL,DECK,-0.6,8); cy(0.06,1.95,galv,FXL,DECK,3.6,8);
    const gx = FXL-0.15; rod([gx,DECK+0.15,3.6],[gx,DECK+0.15,7.3],0.025,galv,5); rod([gx,DECK+1.75,3.6],[gx,DECK+1.75,7.3],0.025,galv,5);
    rod([gx,DECK+0.15,7.3],[gx,DECK+1.75,7.3],0.025,galv,5); rod([gx,DECK+0.15,3.65],[gx,DECK+1.75,7.25],0.02,galv,4); rod([FXL,DECK+1.0,3.6],[gx,DECK+1.0,3.65],0.03,galv,4);
    for(let z=4.0; z<7.2; z+=0.4) rod([gx,DECK+0.15,z],[gx,DECK+1.75,z],0.007,galv,3);
  }
  // utility pole with transformer and the service drop to the fish house
  { const x=15.3, z=5.2, top=DECK+9.0;
    cy(0.15,9.0,woodDk,x,DECK,z,10); bx(0.12,0.12,2.0,woodDk,x,top-0.6,z,0.01);
    [-0.85,0,0.85].forEach(dz => { cy(0.04,0.18,galv,x,top-0.48,z+dz,6); cy(0.07,0.04,M(0x6b7a72),x,top-0.42,z+dz,8); });
    rod([x-0.15,top-1.9,z],[x-0.45,top-1.9,z],0.04,galv,5); cy(0.25,0.75,galv,x-0.55,top-2.3,z,10); cy(0.26,0.05,dark,x-0.55,top-1.55,z,10);
    rod([x-0.55,top-1.5,z],[x,top-0.38,z],0.012,dark,4);
    rod([x-0.15,top-2.6,z],[FX1+0.06,EAVE+0.3,-5.6],0.014,dark,4);
    bx(0.3,0.04,0.3,galv,x,DECK+1.0,z+0.16,0.005);
  }
  // street-side sign and a yard light
  { const x=15.35, z=-1.6; [-0.75,0.75].forEach(dz => cy(0.05,2.6,galv,x,DECK,z+dz,8));
    bx(0.08,0.95,1.9,white,x+0.02,DECK+1.55,z,0.02); bx(0.1,0.2,1.94,T,x+0.03,DECK+2.35,z,0.01);
    [0.3,0.55].forEach((dy,i) => bx(0.02,0.1,1.4-i*0.5,dark,x+0.075,DECK+1.75+dy*0.9,z,0.003)); }
  { const x=15.3, z=-4.5; cy(0.08,5.5,galv,x,DECK,z,8); bx(0.35,0.05,0.35,steel,x,DECK,z,0.005); rod([x,DECK+5.45,z],[x-1.0,DECK+5.65,z],0.04,galv,5); bx(0.6,0.14,0.35,dark,x-1.2,DECK+5.55,z,0.02); bx(0.5,0.03,0.28,lamp,x-1.2,DECK+5.53,z,0.005); }
  // gravel texture: stones, wheel ruts, grass edges, shrubs
  for(let i=0;i<70;i++){ const x=10.5+rnd()*5.2, z=-9.8+rnd()*19.6; if(x>11.6&&x<14.1&&z<-2.8) continue; if(x<14.1&&z>3.6) continue;
    const st=bx(0.08+rnd()*0.14,0.05,0.06+rnd()*0.12,rnd()<0.5?gravelDk:concDk,x,DECK-0.02,z,0.01); st.rotation.y=rnd()*3; }
  [[11.2,-0.8,3.8],[12.9,-0.8,3.8]].forEach(([x,z0,l]) => bx(0.4,0.012,l,gravelDk,x,DECK,z0+l/2,0));
  bx(0.4,0.04,7.6,grass,15.55,DECK-0.01,-5.9,0.005); bx(0.4,0.04,4.0,grass,15.55,DECK-0.01,7.9-2.0,0.005);
  [[15.4,-9.5,0.55],[15.45,-8.6,0.4],[15.35,9.6,0.45],[15.55,-3.2,0.35]].forEach(([x,z,r]) => { const s=add(new THREE.IcosahedronGeometry(r,0),shrub,x,DECK+r*0.7,z); s.scale.y=0.8; });

  // ================= SKIFF tied off the boat's outboard side =================
  { const g=group(3.2,0,8.7);
    const sk = [[-2.0,0.05,0.75,0.12],[-1.5,0.45,0.72,0.02],[-0.5,0.7,0.62,0.0],[1.0,0.75,0.6,0.0],[1.9,0.72,0.6,0.0]];
    const rings = sk.map(([x,b,t,bt]) => [[b,t],[0.85*b,0.3],[0,bt],[-0.85*b,0.3],[-b,t]].map(([z,y]) => [x,y,z]));
    const pos=[], push=(...ps)=>ps.forEach(q=>pos.push(q[0],q[1],q[2]));
    for(let i=0;i<rings.length-1;i++) for(let k=0;k<rings[i].length-1;k++){ const a=rings[i][k],b=rings[i][k+1],c=rings[i+1][k+1],d=rings[i+1][k]; push(a,b,c,a,c,d); }
    const l=rings[rings.length-1]; for(let k=1;k<l.length-1;k++) push(l[0],l[k],l[k+1]);
    const geo=new THREE.BufferGeometry(); geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); geo.computeVertexNormals();
    add(geo, paint(0xd8d6cc,{side:THREE.DoubleSide}), 0,0,0, g);
    bx(3.6,0.03,1.15,paint(0x9aa09a),0.1,0.42,0,0.005,g);
    [-0.6,0.6].forEach(x => bx(0.25,0.05,1.2,woodC,x,0.55,0,0.01,g));
    [1,-1].forEach(s => beamX([-1.5,0.72,s*0.42],[1.9,0.74,s*0.58],0.06,0.06,woodDk,g));
    bx(0.3,0.45,0.3,dark,2.0,0.6,0,0.03,g); bx(0.18,0.3,0.12,dark,2.15,0.95,0,0.02,g); cy(0.04,0.55,dark,2.1,0.15,0,6,g);
    const A=lerpSt(6.8); rod([-1.9,0.78,8.7-8.7], [6.8+BXo-3.2, A[2]+0.7, (A[1]-0.05)+BZo-8.7], 0.02, ropeM, 4, g);
  }
  // gulls loafing on piles and the ridge
  function gull(x,y,z,ry){ const g=group(x,y,z); g.rotation.y=ry;
    const b=add(new THREE.SphereGeometry(0.12,8,6),white,0,0.17,0,g); b.scale.set(1.8,0.85,0.85);
    add(new THREE.SphereGeometry(0.07,8,6),white,0.19,0.28,0,g);
    add(cyl(0.006,0.024,0.09,5),yellowS,0.29,0.27,0,g).rotation.z=-Math.PI/2;
    [1,-1].forEach(s => bx(0.3,0.03,0.07,paint(0x8d9499),-0.05,0.2,s*0.085,0.005,g));
    bx(0.12,0.02,0.08,dark,-0.27,0.19,0,0.005,g);
    [0.03,-0.03].forEach(zz => cy(0.008,0.1,yellowS,0,0.02,zz,4,g)); }
  gull(-11.5,2.48,1.64,0.8); gull(-2.5,2.48,1.64,2.4); gull(5.0,2.48,1.64,-0.5); gull(1.0,RIDGE+0.06,FZC,1.2); gull(4.0,RIDGE+0.06,FZC,-2.0); gull(-15.3,5.2,1.97,0.3);

  // ================= EXTRA DETAIL =================
  // bolt heads where the caps sit on the piles
  rowsX.forEach(x => pz.forEach(z => [1,-1].forEach(s => { const b=add(cyl(0.045,0.045,0.05,6),steel,x+s*0.185,1.5,z); b.rotation.z=Math.PI/2; })));
  // timber kerb (wheel guard) along the berth edge, on spacer blocks
  [[-14.9,-12.85],[-12.15,-8.15],[-7.45,-6.7],[-5.8,-3.35],[-2.65,1.65],[2.35,4.15],[4.85,8.25]].forEach(([a,b]) => {
    bx(b-a,0.18,0.2,woodDk,(a+b)/2,DECK+0.06,1.38,0.02);
    for(let x=a+0.3; x<b; x+=1.2) bx(0.2,0.06,0.2,woodDk,x,DECK,1.38,0.01);
  });
  // retaining wall facing on the shore strip
  for(let z=-9.0; z<10; z+=2) { bx(0.12,1.86,1.96,conc,15.94,0.12,z,0.02); }
  bx(0.25,0.14,20,concDk,15.875,1.94,0,0.02);
  [[-10.0,-1],[10.0,1]].forEach(([z,s]) => { for(let x=11.0;x<16;x+=2) bx(1.96,1.86,0.12,conc,x,0.12,z-s*0.06,0.02); bx(6,0.14,0.25,concDk,13,1.94,z-s*0.125,0.02); });
  // floodlights on the fish house corners
  [[FX0-0.05,FZ1+0.05,-1,1],[FX1+0.05,FZ1+0.05,1,1],[FX0-0.05,FZ0-0.05,-1,-1],[FX1+0.05,FZ0-0.05,1,-1]].forEach(([x,z,sx,sz]) => {
    bx(0.14,0.14,0.14,dark,x,EAVE-0.85,z,0.01); rod([x,EAVE-0.78,z],[x+sx*0.25,EAVE-0.75,z+sz*0.25],0.025,dark,5);
    const f=bx(0.3,0.2,0.3,dark,x+sx*0.33,EAVE-0.85,z+sz*0.33,0.02); f.rotation.y=Math.PI/4; bx(0.22,0.02,0.22,lamp,x+sx*0.33,EAVE-0.86,z+sz*0.33,0.003).rotation.y=Math.PI/4;
  });
  // rake trim + louvred vents on both gable ends
  { const a = Math.atan2(RIDGE-EAVE, 3.0), L = 3.42/Math.cos(a);
    [FX0-0.33, FX1+0.33].forEach(x => [1,-1].forEach(s => { const r = add(box(0.06,0.2,L,0.01),trim,x,RIDGE+0.0-Math.sin(a)*L/2,FZC+s*Math.cos(a)*L/2); r.rotation.x = s*a; }));
    [['nx',-1],['px',1]].forEach(([f,s]) => { if(f==='nx') return; const x=FX1+0.04; bx(0.06,0.6,0.8,trim,x,EAVE+0.15,FZC,0.01); for(let i=0;i<4;i++) bx(0.08,0.04,0.7,stain,x+0.02,EAVE+0.22+i*0.12,FZC,0.003); });
  }
  // conduit runs on the long wall
  rod([6.1,DECK+0.6,FZ0-0.05],[6.1,EAVE-0.4,FZ0-0.05],0.03,galv,5); bx(0.3,0.4,0.12,galv,6.1,DECK+1.2,FZ0-0.08,0.01);
  rod([-0.9,DECK+0.6,FZ0-0.05],[6.1,DECK+0.6,FZ0-0.05],0.025,galv,5);
  // crab pots (square Gulf/Chesapeake style) by the shore end of the pier
  [[8.95,-3.2],[8.95,-2.55],[8.3,-3.2]].forEach(([x,z],k) => { for(let l=0;l<3-k;l++){ const y=DECK+l*0.6;
    bx(0.6,0.58,0.6,paint(0x6f7a5a),x,y,z,0.02); bx(0.62,0.04,0.62,trapBand,x,y+0.27,z,0.005); bx(0.62,0.04,0.62,trapBand,x,y+0.54,z,0.005); bx(0.04,0.58,0.62,trapBand,x,y,z,0.004); } });
  // spare pallets stacked by the fence
  for(let i=0;i<5;i++) pallet(14.9,DECK+i*0.13,-0.0+0.4*0,Math.PI/2+((i%2)*0.06));
  // boat extras: deck floodlights on the mast, cabin-top handrails, name board
  [[0.4,8.0],[-0.4,8.0],[0.4,6.8],[-0.4,6.8]].forEach(([z,y]) => { bx(0.12,0.12,0.12,dark,MX+0.16,y,z*0.35,0.01,BG); const f=bx(0.14,0.22,0.3,dark,MX+0.3,y-0.02,z*0.6,0.02,BG); f.rotation.z=-0.4; bx(0.02,0.18,0.24,lamp,MX+0.38,y-0.02,z*0.6,0.003,BG).rotation.z=-0.4; });
  [1,-1].forEach(s => { [-6.0,-2.3].forEach(x => cy(0.025,0.3,galv,x,3.98,s*1.45,5,BG)); rod([-6.0,4.28,s*1.45],[-2.3,4.28,s*1.45],0.025,galv,5,BG); });
  bx(0.05,0.32,1.6,white,-6.25,5.65,0,0.01,BG); bx(0.06,0.06,1.4,dark,-6.27,5.72,0,0.003,BG);
  // bench and trash can on the shore
  { const x=14.9, z=2.4; [-0.6,0.6].forEach(dz => bx(0.5,0.42,0.08,dark,x,DECK,z+dz,0.01)); [0,0.14,0.28].forEach(dx => bx(0.1,0.05,1.5,woodC,x-0.18+dx,DECK+0.42,z,0.005)); bx(0.06,0.4,1.5,woodC,x+0.12,DECK+0.45,z,0.005);
    cy(0.28,0.95,trim,x,DECK,z-1.4,10); cy(0.3,0.06,dark,x,DECK+0.95,z-1.4,10); }
  // ripples around the berth piles
  for(let k=0;k<17;k+=2){ const r=add(new THREE.TorusGeometry(0.26,0.03,4,14),ripple,-14.5+1.5*k,WT+0.005,1.64); r.rotation.x=Math.PI/2; }
  //@@MORE
}});
