registerVehicle({ id:'droneBase-rts', name:'Drone Facility', nation:'United States', role:'Hardened hangar with a rooftop drone catapult and satellite dish', build(K){
  const {THREE, add, box, cyl, extrude, group, paint, M, mats} = K, PI = Math.PI, V3 = THREE.Vector3;
  const sand = paint(0xc7a878), sandL = paint(0xdcc497), sandD = paint(0xa3885e), roof = paint(0x4c5150), roofL = paint(0x626866),
    org = paint(0xd9541e), orgD = paint(0xb04316), dgrey = paint(0xb9c1c6), dgreyD = paint(0x8a9398), white = paint(0xf0eee6), whiteS = paint(0xf0eee6,{side:THREE.DoubleSide}),
    ribM = paint(0xc3c6c2), gun = paint(0x6d7573), yel = M(0xf0b51c), blk = M(0x1c1c1c), red = M(0xb03422);
  const {team, steel, dark, glass, lamp} = mats;
  const gc = {}; const B = (w,h,d,m,x,y,z,p,b=0.03) => add(gc[[w,h,d,b]] || (gc[[w,h,d,b]] = box(w,h,d,b)), m, x,y,z,p);
  const cc = {}; const C = (r,R,h,m,x,y,z,p,s=12) => add(cc[[r,R,h,s]] || (cc[[r,R,h,s]] = cyl(r,R,h,s)), m, x,y,z,p);
  const UP = new V3(0,1,0);
  const bar = (a,b,t,m,p,round) => { const v = new V3(b[0]-a[0],b[1]-a[1],b[2]-a[2]), l = v.length();
    const o = add(round ? cyl(t/2,t/2,l,8) : box(t,l,t,0.02), m, (a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2, p); o.quaternion.setFromUnitVectors(UP, v.normalize()); return o; };
  const turned = (x,y,z,ry,p) => { const g = group(x,y,z,p); g.rotation.y = ry; return g; };
  // hazard strip: length on local X, height on local Y, faces +Z
  const hz = {}; const hazard = (L,h,x,y,z,p,rz=0) => { const g = group(x,y,z,p); g.rotation.z = rz; B(L,h,0.12,yel,0,0,0,g); const s = h*0.6, k = h*0.8, n = Math.floor((L-k-s)/(2*s))+1, o = -((n-1)*2*s+k+s)/2;
    if(!hz[h]){ const sh = new THREE.Shape([[0,-h/2],[k,h/2],[k+s,h/2],[s,-h/2]].map(q => new THREE.Vector2(...q))); hz[h] = new THREE.ExtrudeGeometry(sh,{depth:0.04,bevelEnabled:false}); }
    for(let i=0;i<n;i++) add(hz[h], blk, o+i*2*s,0,0.06,g); };

  // ---------- pad + hardened hull ----------
  B(40,0.3,30,sandL,0,0.15,0,undefined,0.05);
  const X0 = -19.2, X1 = 16.6, RY = 9.5, W = 14, T = 10.4, KN = 5.4, xm = (X0+X1)/2;
  const prof = (o,top) => [[-W-0.35-o,0.3],[W+0.35+o,0.3],[W+o,KN],[T+o,top],[-T-o,top],[-W-o,KN]];
  const E = turned(0,0,0,PI/2);
  extrude(prof(0,RY), X1-X0, sand, xm, E, 0.05);
  const nb = 9, bw = (X1-X0-1.1)/(nb-1), ribX = i => X0+0.55+i*bw;
  for(let i=0;i<nb;i++) extrude(prof(0.42,RY-0.15), 0.8, sandL, ribX(i), E, 0.05);
  const sl = Math.atan2(RY-KN, W-T), SL = Math.hypot(RY-KN, W-T);
  [-1,1].forEach(s => { const g = turned(0,0,s*W,s>0?0:PI);
    B(X1-X0,1.1,0.4,sandD,s*xm,0.85,0.25,g);
    for(let i=0;i<nb-1;i++){ const x = s*(ribX(i)+bw/2), w = bw-0.95;
      B(w,1.35,0.24,team,x,4.45,0.1,g); [-1,1].forEach(q => B(w,0.1,0.3,white,x,4.45+q*0.72,0.1,g));
      // slot louvre or armoured slit
      if(i%2){ B(2.4,1.5,0.3,gun,x,2.55,0.25,g); for(let k=0;k<5;k++) B(2.1,0.12,0.12,steel,x,2.02+k*0.27,0.42,g); }
      else { B(2.6,0.9,0.36,sandL,x,2.7,0.22,g); B(2.1,0.42,0.1,glass,x,2.7,0.4,g); B(2.8,0.18,0.5,sandD,x,3.22,0.3,g); [-1,1].forEach(q => B(0.1,0.42,0.12,steel,x+q*0.5,2.7,0.42,g)); }
      for(let k=0;k<4;k++) [1.65,3.5].forEach(y => { const o = C(0.07,0.07,0.12,steel,x-1.35+k*0.9,y,0.25,g,6); o.rotation.x = PI/2; });
      // sloped armour plates on the haunch
      const h = group(x,(KN+RY)/2,-(W-T)/2,g); h.rotation.x = -(PI/2-sl);
      B(w,SL-0.7,0.2,i%2?sandL:sandD,0,-0.05,0.05,h); B(w-0.7,1.5,0.14,i%2?roofL:team,0,0.4,0.16,h);
      if(i%2) for(let k=0;k<5;k++) B(w-1,0.12,0.12,dark,0,-0.15+k*0.28,0.26,h);
      // conduit clips on the base course, joint strip, rungs up every other rib
      B(w,0.16,0.14,dgreyD,x,1.2,0.5,g); [-1,0,1].forEach(q => B(0.14,0.3,0.12,steel,x+q*1.4,1.2,0.53,g)); B(w-0.2,0.08,0.1,sandD,x,3.62,0.05,g);
      if(i%2) for(let k=0;k<6;k++) B(0.5,0.07,0.16,yel,x+bw/2-0.0,1.5+k*0.36,0.66,g);
      [-1,1].forEach(a => [-1,1].forEach(b => { const o = C(0.1,0.1,0.14,steel,a*(w/2-0.2),b*(SL/2-0.62),0.17,h,6); o.rotation.x = PI/2; }));
    }
    for(let i=0;i<nb;i++){ const x = s*ribX(i); B(0.36,0.6,0.24,steel,x,3.9,0.62,g); B(0.28,0.14,0.16,lamp,x,3.62,0.64,g); [1.2,2.2,4.9].forEach(y => { const o = C(0.11,0.11,0.12,gun,x,y,0.62,g,6); o.rotation.x = PI/2; }); }
  });

  // ---------- front: blast doors ----------
  { const g = turned(X1,0,0,PI/2);                                  // local X = -world z, +Z out
    [-1,1].forEach(s => { B(1.7,8.2,1.9,sandL,s*7.9,4.4,0.8,g,0.08); B(1.9,0.9,2.1,sandD,s*7.9,0.75,0.85,g); hazard(6.4,0.7,s*7.45,4.2,1.8,g,PI/2);
      B(0.5,0.5,0.4,steel,s*8.3,7.7,1.85,g); B(0.4,0.26,0.1,lamp,s*8.3,7.68,2.1,g); });
    B(17.5,1.75,2.1,sandL,0,8.35,0.85,g,0.08); B(14.6,1.15,0.16,team,0,8.35,1.95,g); hazard(14.1,0.7,0,7.1,1.8,g);
    B(14.1,0.5,1.5,sandD,0,7.25,0.7,g);
    // plain drone symbol over the door
    { const y = 8.35, z = 2.06; B(0.34,1,0.08,white,0,y,z,g); B(5.4,0.24,0.08,white,0,y+0.1,z+0.01,g); B(1.3,0.18,0.08,white,0,y-0.38,z+0.01,g); [-1,1].forEach(s => { B(1.6,0.16,0.08,white,s*5.4,y+0.2,z,g); B(1.6,0.16,0.08,white,s*5.4,y-0.15,z,g); }); }
    [-1,1].forEach(s => { const d = group(s*3.5,0,0.3,g);            // leaves
      B(6.9,6.7,0.7,gun,0,3.7,0,d,0.05); for(let k=0;k<6;k++) B(6.5,0.24,0.24,dgreyD,0,0.9+k*1.12,0.42,d); for(let k=0;k<5;k++) B(0.24,6.4,0.3,dgreyD,-3+k*1.5,3.7,0.42,d);
      for(let i=0;i<4;i++) for(let k=0;k<5;k++) B(1,0.6,0.1,k===3?team:roofL,-2.25+i*1.5,1.46+k*1.12,0.38,d);
      B(0.3,1.2,0.3,yel,-s*2.95,3,0.65,d); B(0.5,0.4,0.5,steel,s*2.6,0.5,0.5,d); });
    B(0.16,6.6,0.2,blk,0,3.7,0.72,g); B(14,0.1,0.34,steel,0,0.34,1.0,g); B(14,0.1,0.2,steel,0,0.34,1.5,g);
    // panel seams, bolts and lifting eyes on the bare concrete
    [-1,1].forEach(s => { [2.4,4.5].forEach(y => B(4.6,0.08,0.1,sandD,s*11.3,y+0.35,0.03,g)); for(let i=0;i<6;i++) for(let k=0;k<2;k++){ const o = C(0.08,0.08,0.12,steel,s*(9.3+i*0.8),k?7.35:4.4,0.06,g,6); o.rotation.x = PI/2; }
      for(let i=0;i<12;i++){ const o = C(0.1,0.1,0.14,gun,s*8.45,0.9+i*0.52,1.8,g,6); o.rotation.x = PI/2; } });
    for(let i=0;i<18;i++){ const o = C(0.1,0.1,0.14,gun,-8.2+i*0.965,9.05,1.95,g,6); o.rotation.x = PI/2; }
    for(let i=0;i<34;i++) B(0.09,0.05,0.9,dgreyD,-6.9+i*0.418,0.34,2.2,g);
    // staff doors and slits either side
    [-1,1].forEach(s => { B(2,3.1,0.3,sandD,s*11.2,1.85,0.12,g); B(1.3,2.4,0.12,org,s*11.2,1.5,0.3,g); B(0.1,0.24,0.12,steel,s*11.2+0.45,1.5,0.4,g); B(2.4,0.24,1.2,sandL,s*11.2,3.6,0.6,g); B(0.6,0.24,0.24,lamp,s*11.2,3.36,0.3,g);
      B(2.6,0.9,0.3,sandL,s*11.1,5.4,0.12,g); B(2.1,0.42,0.12,glass,s*11.1,5.4,0.26,g); B(3.6,0.9,0.14,team,s*11,6.7,0.05,g);
      for(let k=0;k<2;k++){ C(0.24,0.24,1.1,yel,s*9.6,0.85,2.4+k*0.55-0.55,g); C(0.26,0.26,0.2,blk,s*9.6,1,2.4+k*0.55-0.55,g); } });
    hazard(13.8,0.6,0,0.33,2.9,g); g.children[g.children.length-1].rotation.x = -PI/2;
  }
  // ---------- rear wall ----------
  { const g = turned(X0,0,0,-PI/2);
    B(28.5,1.1,0.3,sandD,0,0.85,0.08,g); B(20,1.1,0.18,team,0,7.9,0.05,g);
    [-7.5,7.5].forEach(x => { B(6.4,4.4,0.3,gun,x,4,0.12,g); for(let k=0;k<13;k++) B(5.9,0.14,0.2,steel,x,2.15+k*0.31,0.28,g); [-1,1].forEach(q => B(0.3,4.6,0.34,sandL,x+q*3.25,4,0.16,g)); });
    [-0.35,0.35].forEach(q => B(0.08,9.6,0.08,yel,13+q*0.8-1.9,5.2,0.42,g)); for(let k=0;k<24;k++) B(0.6,0.05,0.06,yel,11.1,0.7+k*0.4,0.42,g); [1.5,4.5,7,9.3].forEach(y => B(0.75,0.08,0.34,steel,11.1,y,0.25,g));
    for(let i=0;i<14;i++) [7.1,8.75].forEach(y => { const o = C(0.09,0.09,0.12,steel,-9.4+i*1.446,y,0.05,g,6); o.rotation.x = PI/2; });
    B(3.6,3.7,0.34,sandL,0,2.1,0.12,g); [-1,1].forEach(q => { B(1.3,2.9,0.12,org,q*0.68,1.75,0.32,g); B(0.08,0.4,0.12,steel,q*0.16,1.7,0.4,g); B(0.5,0.5,0.06,glass,q*0.68,2.5,0.38,g); }); B(3.9,0.26,0.7,sandD,0,4.05,0.35,g);
    [-11.9,-3.2,3.2].forEach(x => { B(0.8,5.6,0.36,sandL,x,3.1,0.12,g); B(0.4,0.4,0.3,steel,x,5.5,0.42,g); B(0.3,0.14,0.2,lamp,x,5.25,0.42,g); }); }

  // ---------- roof deck ----------
  B(X1-X0-0.7,0.16,2*T-0.8,roof,xm,RY+0.06,0);
  [-1,1].forEach(s => { B(X1-X0,0.75,0.5,sandL,xm,RY+0.3,s*(T-0.2)); B(0.5,0.75,2*T-0.9,sandL,s>0?X1-0.25:X0+0.25,RY+0.3,0);
    for(let i=0;i<20;i++) B(0.08,1.05,0.08,yel,X0+0.4+i*1.846,RY+1.15,s*(T-0.2)); [1.2,1.65].forEach(y => B(X1-X0-0.7,0.08,0.08,yel,xm,RY+y,s*(T-0.2))); });
  for(let i=0;i<12;i++) B(0.08,0.05,2*T-1,roofL,X0+2.4+i*3,RY+0.16,0);
  for(let i=0;i<18;i++) [-1,1].forEach(s => { B(0.3,0.16,0.3,steel,X0+1.4+i*2,RY+0.2,s*(T-0.9)); B(0.2,0.12,0.2,lamp,X0+1.4+i*2,RY+0.3,s*(T-0.9)); });
  // roof hatches and mushroom vents
  [[-3.5,7.9],[0.3,7.9],[4.1,7.9],[-13,-7.9],[-4,-7.9],[8,-7.9],[13,-7.9]].forEach(([x,z]) => { B(2.5,0.5,2.3,sandD,x,RY+0.36,z); B(2.2,0.2,2,gun,x,RY+0.7,z); B(1.6,0.08,0.14,yel,x,RY+0.84,z); [-1,1].forEach(q => B(0.3,0.16,0.4,steel,x+q*0.75,RY+0.72,z-1.05)); });
  [[-8.6,-8.4],[-8.6,-6.6],[2,-8.4],[2,-6.8]].forEach(([x,z]) => { C(0.4,0.5,1.1,dgrey,x,RY+0.65,z); C(0.72,0.72,0.22,dgrey,x,RY+1.25,z); C(0.2,0.72,0.3,dgrey,x,RY+1.5,z); });
  // ---------- launch-control cab ----------
  { const g = group(11.6,RY+0.1,6.6); B(6,1.5,5.4,sand,0,0.75,0,g,0.06); B(5.7,1.5,5.1,glass,0,2.2,0,g); B(6.8,0.4,6.2,sandL,0,3.1,0,g,0.08); B(5.6,0.14,5,roof,0,3.34,0,g); B(6.06,0.5,5.46,team,0,1.1,0,g);
    for(let i=0;i<5;i++) [-1,1].forEach(s => B(0.18,1.5,0.18,white,-2.85+i*1.425,2.2,s*2.55,g)); for(let i=0;i<5;i++) [-1,1].forEach(s => B(0.18,1.5,0.18,white,s*2.85,2.2,-2.4+i*1.2,g));
    B(1.6,0.9,1.4,dgrey,-1.2,3.85,-1,g); C(0.45,0.45,0.14,dark,-1.2,4.36,-1,g); C(0.75,0.75,0.5,dgrey,1.4,3.65,1,g,14); add(new THREE.SphereGeometry(0.75,14,7,0,PI*2,0,PI/2), white, 1.4,3.9,1,g); B(0.1,2.1,1,org,-3.05,1.05,1.2,g); }

  // ---------- satellite dish ----------
  { const DX = -12.4, DZ = 5.75, DY = 16.6, R = 6.8, dep = 1.9;
    C(3.2,3.5,1.1,sandL,DX,RY+0.65,DZ,undefined,24); C(3.24,3.24,0.4,team,DX,RY+0.85,DZ,undefined,24); C(1.7,2.5,4.4,white,DX,RY+3.4,DZ,undefined,16); C(2.1,2.1,0.4,steel,DX,RY+5.4,DZ,undefined,20);
    for(let i=0;i<16;i++){ const a = i*PI/8; C(0.12,0.12,0.2,steel,DX+Math.cos(a)*2.85,RY+1.28,DZ+Math.sin(a)*2.85,undefined,6); if(i%2){ const o = B(0.7,1.5,0.18,ribM,DX+Math.cos(a)*2.6,RY+1.9,DZ+Math.sin(a)*2.6); o.rotation.y = -a; } }
    const az = turned(DX,0,DZ,0.62-PI/2);                               // local X aims at the target
    B(2.2,1.2,2.2,ribM,-0.2,RY+6,0,az); [-1,1].forEach(s => { B(1.5,3,0.5,ribM,-0.5,DY-0.9,s*1.35,az); const o = C(0.55,0.55,0.8,steel,-0.6,DY,s*1.4,az,14); o.rotation.x = PI/2; });
    const d = group(-0.6,DY,0,az); d.rotation.z = -(PI/2-0.6);         // local Y = boresight
    B(1.9,1.5,2.1,ribM,0,0.3,0,d); C(1.6,1.1,0.8,ribM,0,1.2,0,d,16); B(1.1,1.6,1.6,gun,0,-0.8,0,d); B(1.2,0.5,1.7,team,0,-1.1,0,d);
    const y0 = 1.5, yOf = r => y0+dep*(r/R)*(r/R), pr = []; for(let i=0;i<=10;i++){ const r = R*i/10; pr.push(new THREE.Vector2(Math.max(r,0.001),yOf(r))); }
    add(new THREE.LatheGeometry(pr,40), whiteS, 0,0,0,d);
    const rim = add(new THREE.TorusGeometry(R,0.2,8,40), team, 0,yOf(R),0,d); rim.rotation.x = PI/2;
    [2.6,5.1].forEach(r => { const t = add(new THREE.TorusGeometry(r,0.05,6,40), ribM, 0,yOf(r)+0.03,0,d); t.rotation.x = PI/2; const u = add(new THREE.TorusGeometry(r,0.14,6,40), ribM, 0,yOf(r)-0.16,0,d); u.rotation.x = PI/2; });
    for(let i=0;i<20;i++){ const g = group(0,0,0,d); g.rotation.y = i*PI/10; for(let k=1;k<6;k++){ const a = k*R/6-0.25, b = Math.min(a+R/6,R); bar([a,yOf(a)-0.24,0],[b,yOf(b)-0.24,0],0.2,ribM,g); bar([a,yOf(a)+0.02,0],[b,yOf(b)+0.02,0],0.07,ribM,g); } }
    C(0.7,1,0.8,dgrey,0,y0+0.35,0,d,14); C(0.45,0.6,1,org,0,y0+1.1,0,d,12);
    for(let i=0;i<4;i++){ const a = i*PI/2+PI/4, r = R*0.72; bar([Math.cos(a)*r,yOf(r),Math.sin(a)*r],[Math.cos(a)*0.5,6.6,Math.sin(a)*0.5],0.17,steel,d,1); }
    C(1.15,0.5,0.6,white,0,6.8,0,d,16); C(0.6,0.9,0.5,team,0,7.3,0,d,16); add(new THREE.SphereGeometry(0.2,8,6), red, 0,7.6,0,d);
    [-1,1].forEach(s => { bar([-1.2,RY+5.5,s*0.6],[-1.7,DY+0.3,s*0.6],0.4,steel,az,1); }); }

  // ---------- catapult rail ----------
  const RZ = -1.3, A = 0.47, L = 34.5, OX = -17.6, OY = RY+1.6, at = s => [OX+s*Math.cos(A), OY+s*Math.sin(A)];
  const Q = group(OX,OY,RZ); Q.rotation.z = A;
  [-1,1].forEach(s => { B(L,0.42,0.42,org,L/2,0,s*1.05,Q); B(L-1,0.32,0.32,org,L/2,-1.7,s*0.8,Q); B(L,0.24,0.2,steel,L/2,0.32,s*1.05,Q); B(L-4,0.5,0.1,team,L/2-1,0.0,s*1.3,Q);
    for(let i=0;i<19;i++){ const x = 0.8+i*1.8; bar([x,-0.1,s*1.05],[x,-1.7,s*0.8],0.22,orgD,Q); if(i<18) bar([x,i%2?-0.1:-1.7,s*(i%2?1.05:0.8)],[x+1.8,i%2?-1.7:-0.1,s*(i%2?0.8:1.05)],0.2,orgD,Q); } });
  for(let i=0;i<38;i++) B(0.2,0.14,2.1,i%2?steel:gun,0.6+i*0.9,0.02,0,Q); for(let i=0;i<18;i++) B(0.18,0.18,1.5,orgD,1.7+i*1.8,-1.7,0,Q);
  B(L-1.5,0.12,0.3,dark,L/2,0.14,0,Q); B(0.7,1.5,2.9,red,L-0.1,-0.3,0,Q,0.08); B(0.8,1.2,2.9,yel,0.1,-0.4,0,Q); [-1,1].forEach(s => { const g = group(L-3.2,-0.85,s*1.2,Q); g.rotation.y = s>0?0:PI; hazard(4.8,1.1,0,0,0.05,g); });
  // trestles
  [[9,1.5],[18.5,2.6],[28,3.7]].forEach(([s,sp],n) => { const [x,y] = at(s), yt = y-1.7; [-1,1].forEach(k => { bar([x+0.6,yt+0.1,RZ+k*0.9],[x+0.6,RY+0.4,RZ+k*sp],0.62,org); B(1.7,0.5,1.7,sandD,x+0.6,RY+0.35,RZ+k*sp); B(1.2,0.16,1.2,steel,x+0.6,RY+0.66,RZ+k*sp); [-1,1].forEach(a => [-1,1].forEach(b => C(0.09,0.09,0.3,gun,x+0.6+a*0.48,RY+0.72,RZ+k*sp+b*0.48,undefined,6)));
      if(n) bar([at(s-7)[0],at(s-7)[1]-1.75,RZ+k*0.8],[x+0.6,RY+1.6+n,RZ+k*(sp-(sp-0.9)*(1.2+n)/(yt-RY))],0.34,orgD); });
    const m = Math.max(1,Math.round((yt-RY)/2.6)), w = q => sp+(0.9-sp)*q, h = q => RY+0.5+(yt-RY-0.5)*q; for(let i=0;i<m;i++){ const a = (i+0.12)/m, b = (i+1)/m; B(0.36,0.36,2*w(a),orgD,x+0.6,h(a),RZ); bar([x+0.6,h(a),RZ-w(a)],[x+0.6,h(b),RZ+w(b)],0.24,orgD); bar([x+0.6,h(a),RZ+w(a)],[x+0.6,h(b),RZ-w(b)],0.24,orgD); } });
  // access stair up the right side of the rail
  for(let i=0;i<46;i++){ const [x,y] = at(1.6+i*0.7), g = B(0.5,0.07,0.95,gun,x+0.1,y-0.35,RZ-1.85); if(i%4===0){ B(0.07,1.15,0.07,yel,x,y+0.25,RZ-2.3); B(0.1,0.14,1.1,orgD,x,y-0.48,RZ-1.75); } }
  [-0.35,0.3,0.8].forEach((h,i) => { const a = at(1.4), b = at(33.2); bar([a[0],a[1]+h,RZ-2.32],[b[0],b[1]+h,RZ-2.32],i?0.07:0.2,i?yel:org); });
  // launch-line chevrons and tie-down points on the deck
  for(let i=0;i<5;i++) [-1,1].forEach(s => { const o = B(2.4,0.05,0.4,yel,9.6+i*1.3,RY+0.17,RZ+s*0.82); o.rotation.y = s*0.78; });
  for(let i=0;i<13;i++) [-9.4,3.9].forEach(z => { C(0.2,0.2,0.08,steel,X0+1.6+i*2.6,RY+0.17,z,undefined,8); B(0.3,0.06,0.08,yel,X0+1.6+i*2.6,RY+0.22,z); });
  // cable trays from the dish and the cab to the rail foot
  B(0.6,0.24,3.4,gun,-14.6,RY+0.26,2); for(let i=0;i<8;i++) B(0.66,0.08,0.08,steel,-14.6,RY+0.4,0.5+i*0.42); B(19,0.22,0.5,gun,-0.4,RY+0.25,5.2); for(let i=0;i<30;i++) B(0.08,0.08,0.56,steel,-9.6+i*0.64,RY+0.38,5.2);
  // winch house at the foot
  B(3,1.5,3.4,gun,OX+1.6,RY+0.8,RZ-3.3); B(3.1,0.4,3.5,team,OX+1.6,RY+1.2,RZ-3.3); { const o = C(0.7,0.7,2.6,steel,OX+1.6,RY+1.5,RZ-0.6,undefined,16); o.rotation.x = PI/2; }
  // ---------- drone on its cradle ----------
  const SC = 24.4; B(5,0.3,2.5,yel,SC,0.6,0,Q); [-1.8,1.6].forEach(x => { B(0.4,1.5,0.4,steel,SC+x,1.3,0.55,Q); B(0.4,1.5,0.4,steel,SC+x,1.3,-0.55,Q); B(0.6,x<0?0.66:0.4,1.8,yel,SC+x,x<0?1.98:1.85,0,Q); });
  { const D = group(SC,3.25,0,Q); D.scale.setScalar(1.12);
    const lp = [[-6.4,0.02],[-6.3,0.42],[-4,0.72],[-1,1.02],[2,1.12],[3.4,1.3],[4.8,1.5],[5.9,1.4],[6.7,1],[7.15,0.5],[7.3,0.02]].map(q => new THREE.Vector2(q[1],q[0]));
    const f = add(new THREE.LatheGeometry(lp,16), dgrey, 0,0,0,D); f.rotation.z = -PI/2;
    const wing = (pts,h,m,y,p) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(q => new THREE.Vector2(q[0],-q[1]))),{depth:h,bevelEnabled:false}); g.rotateX(-PI/2); return add(g,m,0,y,0,p); };
    const le = z => 1.75-0.75*z/12, te = z => -0.95+0.45*z/12;
    [-1,1].forEach(s => { const pt = (a,b,o=0) => [[le(a)+o,s*a],[le(b)+o,s*b],[te(b)-o,s*b],[te(a)-o,s*a]];
      wing(pt(0,11.9),0.32,dgrey,0.42,D); wing(pt(7.4,10.2,0.04),0.44,team,0.36,D); wing(pt(11.55,12,0.04),0.44,dgreyD,0.36,D);
      wing([[te(1.5)+0.5,s*1.5],[te(7)+0.45,s*7],[te(7)+0.36,s*7],[te(1.5)+0.4,s*1.5]],0.05,dark,0.74,D);
      for(let i=0;i<5;i++) B(1.6-i*0.1,0.04,0.05,dgreyD,0.4,0.76,s*(2+i*1.3),D);
      // V-tail
      const v = group(-4.7,0.35,s*0.3,D); v.rotation.x = s*0.75; const t = extrude([[0.9,0],[-0.9,0],[-1.3,3.7],[-0.2,3.7]],0.22,dgrey,0,v,0.03); extrude([[0.05,2.5],[-1.2,2.5],[-1.36,3.75],[-0.16,3.75]],0.32,team,0,v,0.02);
      // underwing pods, body side stripe
      B(1.6,0.5,0.24,dgreyD,0.5,0.15,s*4.2,D); const o = C(0.26,0.26,2.4,dgreyD,0.6,-0.15,s*4.2,D,10); o.rotation.z = PI/2; add(new THREE.SphereGeometry(0.26,10,6), white, 1.8,-0.15,s*4.2,D); B(1.6,0.3,0.1,team,-1.6,0.05,s*0.97,D); });
    B(3.4,0.6,1.3,dgrey,0.4,0.75,0,D,0.1); B(2,0.6,0.9,dgreyD,-3.1,0.85,0,D,0.1); B(0.1,0.4,0.7,blk,-2.07,0.9,0,D); B(1.5,0.1,0.5,dark,3.2,1.24,0,D);
    // sensor turret, pitot, pusher propeller
    C(0.45,0.45,0.5,dgreyD,4.9,-1.5,0,D); add(new THREE.SphereGeometry(0.62,14,10), dgreyD, 4.9,-1.95,0,D); B(0.3,0.4,0.5,glass,5.4,-2,0,D); bar([7.2,0,0],[8.2,0,0],0.09,steel,D,1);
    const h = add(new THREE.ConeGeometry(0.42,0.9,12), dark, -6.75,0,0,D); h.rotation.z = PI/2; for(let k=0;k<3;k++){ const b = group(-6.6,0,0,D); b.rotation.x = k*2*PI/3; B(0.12,2,0.36,blk,0,1.1,0,b); B(0.14,0.3,0.38,yel,0,2,0,b); }
  }
}});
