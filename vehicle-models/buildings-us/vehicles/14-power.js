registerVehicle({ id:'power', name:'Power plant', nation:'United States', role:'Generates electricity', build(K){
  const {THREE, add, box, cyl, plate, frustum, group, paint, M, mats} = K;
  const R = K.root, T = mats.team, G = 0.15;   // G = top of the lot slab
  // ---------- materials ----------
  const C = {
    gravel: paint(0x8e8b84), asphalt: M(0x3c3e40), concrete: paint(0xa9a69e), line: M(0xeeeee8), yline: M(0xd9b43a),
    hall: paint(0xb9bcb6), hallRib: paint(0xa6aaa5), trim: paint(0x56606a), roof: paint(0x9ea3a3),
    hrsg: paint(0xa4aaac), hrsgRib: paint(0x8f9597), stack: paint(0x92969a), steel: paint(0x6c7378), yellow: paint(0xd7ad2c),
    ct: paint(0x8f9ea6), ctDark: paint(0x637077), louvre: paint(0x75838a), xfmr: paint(0x8b9297), xfmrDark: paint(0x737a80),
    porcelain: M(0x7a4127), polymer: M(0x9ba3a6), galv: paint(0xa9aca8), brick: paint(0x86493a), tank: paint(0xc9c8c0),
    pipe: paint(0x878c8c), jacket: paint(0xc3c1b7), white: paint(0xdcdbd5), membrane: paint(0xd2d1ca),
    fabric: M(0x9aa0a2, {transparent:true, opacity:0.22, side:THREE.DoubleSide, depthWrite:false}),
    glass: mats.glass, dark: mats.dark, rubber: mats.rubber, red: mats.red, lamp: mats.lamp,
  };
  // ---------- helpers ----------
  // box with its BASE at y
  const B = (w,h,d,mat,x,y,z,p=R,bev=0) => add(box(w,h,d,bev), mat, x, y+h/2, z, p);
  // vertical cylinder with its base at y
  const Cy = (rt,rb,h,mat,x,y,z,seg=12,p=R) => add(cyl(rt,rb,h,seg), mat, x, y+h/2, z, p);
  const UP = new THREE.Vector3(0,1,0);
  // round rod between two points
  function rod(a,b,r,mat,seg=6,p=R){
    const A = new THREE.Vector3(...a), E = new THREE.Vector3(...b), d = E.clone().sub(A), L = d.length();
    const m = add(cyl(r,r,L,seg), mat, (A.x+E.x)/2, (A.y+E.y)/2, (A.z+E.z)/2, p);
    m.quaternion.setFromUnitVectors(UP, d.normalize()); return m;
  }
  // square bar between two points
  function bar(a,b,w,mat,p=R){
    const A = new THREE.Vector3(...a), E = new THREE.Vector3(...b), d = E.clone().sub(A), L = d.length();
    const m = add(new THREE.BoxGeometry(w,L,w), mat, (A.x+E.x)/2, (A.y+E.y)/2, (A.z+E.z)/2, p);
    m.quaternion.setFromUnitVectors(UP, d.normalize()); return m;
  }
  // horizontal cylinder along X or Z, centred
  function hcyl(r,len,mat,x,y,z,axis='x',seg=12,p=R){
    const m = add(cyl(r,r,len,seg), mat, x, y, z, p);
    if(axis==='x') m.rotation.z = Math.PI/2; else m.rotation.x = Math.PI/2; return m;
  }

  // generic railing through plan points [[x,z]...] standing at height y
  function railing(pts, y, mat=C.yellow, p=R, h=1.07, post=1.8){
    for(let i=0;i<pts.length-1;i++){
      const [x1,z1]=pts[i], [x2,z2]=pts[i+1], L=Math.hypot(x2-x1,z2-z1), n=Math.max(1,Math.round(L/post));
      for(let k=(i===0?0:1);k<=n;k++){ const t=k/n; B(0.05,h,0.05,mat,x1+(x2-x1)*t,y,z1+(z2-z1)*t,p); }
      bar([x1,y+h,z1],[x2,y+h,z2],0.05,mat,p); bar([x1,y+h*0.52,z1],[x2,y+h*0.52,z2],0.04,mat,p);
    }
  }
  // stair flight running along X (axis 'x') or Z, from (a0,y0) to (a1,y1), centred on c across, width w
  function flight(a0,y0,a1,y1,c,w,mat=C.yellow,p=R,axis='x',rails=true){
    const P = (a,y,b) => axis==='x' ? [a,y,b] : [b,y,a];
    for(const s of [-1,1]){
      bar(P(a0,y0,c+s*w/2), P(a1,y1,c+s*w/2), 0.1, C.steel, p);
      if(rails){ bar(P(a0,y0+0.95,c+s*w/2), P(a1,y1+0.95,c+s*w/2), 0.045, mat, p);
        B(0.05,0.95,0.05,mat,...P(a0+(a1-a0)*0.5, y0+(y1-y0)*0.5, c+s*w/2), p); }
    }
    const n = Math.max(2, Math.round(Math.abs(y1-y0)/0.4));
    for(let k=1;k<n;k++){ const t=k/n; const a=a0+(a1-a0)*t, y=y0+(y1-y0)*t;
      if(axis==='x') B(0.3,0.04,w,C.steel,a,y-0.02,c,p); else B(w,0.04,0.3,C.steel,c,y-0.02,a,p); }
  }
  // vertical ladder on a face: from y0 to y1 at (x,z), rails spread along 'axis'
  function ladder(x,y0,y1,z,axis='x',p=R,cage=false,out=[0,0]){
    const o = axis==='x' ? [0.22,0] : [0,0.22];
    for(const s of [-1,1]) B(0.05,y1-y0,0.05,C.steel,x+s*o[0],y0,z+s*o[1],p);
    for(let y=y0+0.35;y<y1-0.1;y+=0.45) B(axis==='x'?0.44:0.03,0.03,axis==='x'?0.03:0.44,C.steel,x,y,z,p);
    if(cage){ // safety cage hoops pushed out by out=[dx,dz]
      for(let y=y0+2.4;y<y1;y+=1.2){ const m=add(new THREE.TorusGeometry(0.36,0.025,4,10), C.steel, x+out[0]*0.36, y, z+out[1]*0.36, p); m.rotation.x=Math.PI/2; }
      for(const s of [-1,1]) bar([x+out[0]*0.68+s*o[0]*1.2, y0+2.4, z+out[1]*0.68+s*o[1]*1.2],[x+out[0]*0.68+s*o[0]*1.2, y1, z+out[1]*0.68+s*o[1]*1.2],0.03,C.steel,p);
    }
  }
  // post insulator / bushing with sheds, base at y
  function insul(x,y,z,h,r,mat=C.porcelain,p=R,sheds=5){
    Cy(r*0.55,r*0.6,h,mat,x,y,z,8,p);
    for(let k=0;k<sheds;k++) Cy(r,r,0.05,mat,x,y+h*(0.18+0.7*k/Math.max(1,sheds-1)),z,8,p);
    Cy(r*0.5,r*0.5,0.12,C.galv,x,y+h,z,8,p);
  }
  // square lattice truss between two points (corner chords, panel rings, zig-zag diagonals)
  function lattice(a,b,w,panel,mat=C.galv,p=R,th=0.07){
    const A=new THREE.Vector3(...a), E=new THREE.Vector3(...b), d=E.clone().sub(A), L=d.length(); d.normalize();
    const ref = Math.abs(d.y)>0.9 ? new THREE.Vector3(1,0,0) : new THREE.Vector3(0,1,0);
    const u=new THREE.Vector3().crossVectors(d,ref).normalize(), v=new THREE.Vector3().crossVectors(d,u).normalize();
    const cs=[[1,1],[1,-1],[-1,-1],[-1,1]].map(([i,j])=>u.clone().multiplyScalar(i*w/2).add(v.clone().multiplyScalar(j*w/2)));
    const n=Math.max(1,Math.round(L/panel)), at=(k,c)=>A.clone().addScaledVector(d,L*k/n).add(cs[c]).toArray();
    for(let c=0;c<4;c++) bar(at(0,c),at(n,c),th*1.3,mat,p);
    for(let k=0;k<=n;k++) for(let c=0;c<4;c++) bar(at(k,c),at(k,(c+1)%4),th,mat,p);
    for(let k=0;k<n;k++) for(let c=0;c<4;c++){ const c2=(c+1)%4; if((k+c)%2) bar(at(k,c),at(k+1,c2),th*0.8,mat,p); else bar(at(k,c2),at(k+1,c),th*0.8,mat,p); }
  }


  // ================= LOT =================
  B(50, G, 40, C.gravel, 0, 0, 0);                 // gravel yard slab
  const A1 = G + 0.03;                              // asphalt top
  const asph = (x0,x1,z0,z1) => B(x1-x0, 0.03, z1-z0, C.asphalt, (x0+x1)/2, G, (z0+z1)/2);
  asph(14.6, 24.45, -10.5, 7.4);                    // front apron and parking
  asph(12.4, 14.6, -10.5, 19.4);                    // east road between hall and offices
  asph(-19.5, 12.4, 9.3, 11.7);                     // north road under the pipe bridge
  // parking stall lines, wheel stops
  for(let k=0;k<5;k++) B(5, 0.012, 0.1, C.line, 21.5, A1, -3.2 + k*2.6);
  for(let k=0;k<4;k++) B(0.2, 0.12, 1.6, C.concrete, 23.55, A1, -1.9 + k*2.6);
  // accessible stall hatching + stop bar at the gate + road centre dashes
  for(let k=0;k<4;k++){ const m = B(0.9, 0.012, 0.08, C.line, 20.4+k*0.9, A1, 5.9); m.rotation.y = 0.8; }
  B(0.3, 0.012, 5.6, C.line, 23.6, A1, -7.2);
  for(let z=-8; z<18; z+=3) B(0.12, 0.012, 1.5, C.yline, 13.5, A1, z);
  for(let x=-17; x<12; x+=3) B(1.5, 0.012, 0.12, C.yline, x, A1, 10.5);
  // concrete kerbs round the apron
  B(9.8, 0.15, 0.2, C.concrete, 19.55, A1, 7.5);
  B(0.2, 0.15, 6.5, C.concrete, 24.35, A1, 1.0);
  // lawn strip in front of the offices
  B(1.3, 0.06, 11.9, paint(0x5d7a3a), 23.7, G, 13.45);

  // ---------- perimeter chain-link fence with barbed-wire arms ----------
  const FX = 24.5, FZ = 19.5, FH = 2.2;
  function fenceRun(x1,z1,x2,z2, h=FH, wire=true){
    const L = Math.hypot(x2-x1,z2-z1), n = Math.max(1, Math.round(L/3)), ang = Math.atan2(z2-z1, x2-x1);
    // which way is "out": away from lot centre
    const nx = -(z2-z1)/L, nz = (x2-x1)/L, mx=(x1+x2)/2, mz=(z1+z2)/2;
    const so = (nx*mx + nz*mz) > 0 ? 1 : -1;
    for(let k=0;k<=n;k++){
      const t = k/n, x = x1+(x2-x1)*t, z = z1+(z2-z1)*t;
      Cy(0.045,0.045,h,C.galv,x,G,z,6);
      if(wire){ const a = bar([x,G+h-0.05,z],[x+nx*so*0.35,G+h+0.3,z+nz*so*0.35],0.04,C.galv); }
    }
    rod([x1,G+h,z1],[x2,G+h,z2],0.03,C.galv,5);
    rod([x1,G+0.1,z1],[x2,G+0.1,z2],0.015,C.galv,4);
    const f = add(new THREE.PlaneGeometry(L, h-0.1), C.fabric, mx, G+0.05+(h-0.1)/2, mz); f.rotation.y = -ang;
    if(wire) for(const k of [1,2,3]) rod([x1+nx*so*0.12*k, G+h+0.1*k, z1+nz*so*0.12*k],[x2+nx*so*0.12*k, G+h+0.1*k, z2+nz*so*0.12*k],0.012,C.galv,3);
  }
  fenceRun(-FX,-FZ, FX,-FZ);
  fenceRun(-FX, FZ, FX, FZ);
  fenceRun(-FX,-FZ,-FX, FZ);
  fenceRun( FX, FZ, FX,-4);
  fenceRun( FX,-10, FX,-FZ);
  // gate posts and the open sliding gate (parked inside the fence line)
  for(const z of [-4,-10]) Cy(0.1,0.1,FH+0.3,C.galv,FX,G,z,8);
  {
    const gx = 24.1, z0 = -16.2, z1 = -10.2;
    for(const z of [z0, z1]) B(0.08, FH-0.15, 0.08, C.galv, gx, G+0.15, z);
    for(const y of [G+0.2, G+FH]) B(0.08,0.08,6,C.galv,gx,y,(z0+z1)/2);
    bar([gx,G+0.2,z0],[gx,G+FH,z1],0.05,C.galv);
    const f = add(new THREE.PlaneGeometry(6, FH-0.2), C.fabric, gx, G+0.2+(FH-0.2)/2, (z0+z1)/2); f.rotation.y = Math.PI/2;
    for(const z of [z0+0.4, z1-0.4]){ const w = add(cyl(0.12,0.12,0.06,10), C.dark, gx, G+0.12, z); w.rotation.z = Math.PI/2; }
    for(const z of [-16.6, -9.9]) Cy(0.06,0.06,FH,C.galv,gx-0.05,G,z,6);   // gate guide posts
    B(0.16,0.16,0.12,C.galv,gx,G+FH-0.3,-9.9);
  }

  // ================= TURBINE HALL (x 0..12, z -9..9) =================
  const HB = G + 0.12, HT = HB + 14;                 // wall base and eave height
  const roofY = x => HT + 0.8*(1 - Math.abs(x-6)/6.3);
  B(12.6, 0.12, 18.6, C.concrete, 6, G, 0);
  B(12, 14, 18, C.hall, 6, HB, 0);
  B(12.16, 1.0, 18.16, C.concrete, 6, HB, 0);        // concrete base course
  for(let z=-8.5; z<=8.51; z+=1) for(const s of [-1,1]) B(0.07, 12.75, 0.08, C.hallRib, 6+s*6.035, HB+1, z);
  for(let x=0.5; x<=11.51; x+=1) for(const s of [-1,1]) B(0.08, 12.75, 0.07, C.hallRib, x, HB+1, s*9.035);
  B(12.3, 0.4, 18.3, C.trim, 6, HT-0.4, 0);          // eave trim
  frustum([[-0.3,-9.3],[12.3,-9.3],[12.3,9.3],[-0.3,9.3]], [[5.9,-9.3],[6.1,-9.3],[6.1,9.3],[5.9,9.3]], HT, HT+0.8, C.roof);
  for(let z=-8.4; z<=8.41; z+=1.4) for(const s of [-1,1]) bar([6+s*6.25, HT+0.03, z],[6+s*0.15, HT+0.79, z],0.06,C.hallRib);
  B(0.5, 0.12, 18.6, C.trim, 6, HT+0.76, 0);         // ridge cap
  for(let z=-7.5; z<=7.51; z+=2.5){ Cy(0.22,0.22,0.35,C.galv,6,HT+0.8,z,8); Cy(0.38,0.3,0.45,C.galv,6,HT+1.15,z,10); Cy(0.1,0.38,0.12,C.galv,6,HT+1.6,z,10); }
  // gutters and downpipes on both eaves
  for(const s of [-1,1]){
    B(0.28, 0.28, 18.6, C.trim, 6+s*6.25, HT-0.2, 0);
    for(const z of [-8.6, -3.2, 3.2, 8.6]){
      if(s<0 && Math.abs(Math.abs(z)-5)<2.6) continue;  // skip where the exhaust ducts are
      B(0.16, 13.9, 0.16, C.trim, 6+s*6.17, HB+0.2, z);
      B(0.16, 0.16, 0.4, C.trim, 6+s*6.25, HT-0.3, z);
    }
  }
  // team-colour bands: both long walls (x faces) and both gable walls
  for(const s of [-1,1]){
    for(const zc of [-7.2,-3.6,0,3.6,7.2]) B(0.08, 0.9, 3.1, T, 6+s*6.1, HT-2.3, zc);
    for(const xc of [1.5,4.5,7.5,10.5]) B(2.6, 0.9, 0.08, T, xc, HT-2.3, s*9.1);
  }
  // translucent clerestory strips on the gable walls
  const panelM = paint(0xdfe6e3);
  for(const s of [-1,1]) for(const xc of [2,6,10]){ B(3.4, 1.4, 0.1, panelM, xc, HT-4.6, s*9.09); B(3.5,0.08,0.16,C.trim,xc,HT-4.68,s*9.09); }
  // front (x = 12) wall: big roll-up door, personnel doors, louvres, windows, lights
  {
    const fx = 12;
    B(0.2, 8.4, 6.5, C.trim, fx+0.05, HB, 0);
    B(0.12, 8.0, 6.0, C.hallRib, fx+0.12, HB, 0);
    for(let y=0.55; y<8; y+=0.55) B(0.06, 0.05, 6.0, C.trim, fx+0.2, HB+y, 0);
    B(0.6, 0.7, 6.6, C.trim, fx+0.3, HB+8.4, 0);       // door coil hood
    for(const z of [-3.6, 3.6]){ Cy(0.14,0.14,1.1,C.yellow,fx+0.5,G,z,8); Cy(0.16,0.16,0.08,C.yellow,fx+0.5,G+1.1,z,8); }
    for(const z of [-6.6, 6.6]){
      B(0.1, 2.25, 1.0, C.trim, fx+0.06, HB, z);
      B(0.04, 0.6, 0.35, C.glass, fx+0.12, HB+1.3, z+0.2);
      B(0.9, 0.08, 1.5, C.trim, fx+0.45, HB+2.5, z);   // door canopy
      for(const zz of [z-0.65,z+0.65]) bar([fx+0.02,HB+2.0,zz],[fx+0.85,HB+2.5,zz],0.05,C.trim);
      B(0.16,0.2,0.3,C.trim,fx+0.08,HB+2.75,z); B(0.08,0.12,0.24,C.lamp,fx+0.18,HB+2.72,z);
    }
    for(const z of [-6.5,-2,2,6.5]){ B(0.1, 1.2, 2.6, C.trim, fx+0.06, HB+10.6, z); B(0.06,1.0,2.4,C.glass,fx+0.12,HB+10.7,z); }
    for(const z of [-4.8, 4.8]){ B(0.14, 1.6, 1.6, C.trim, fx+0.07, HB+4.2, z); for(let y=0.15;y<1.5;y+=0.22) B(0.08,0.05,1.5,C.steel,fx+0.17,HB+4.2+y,z); }
    for(const z of [-8.2, 8.2]){ B(0.5,0.12,0.12,C.trim,fx+0.25,HB+7.5,z); B(0.25,0.3,0.45,C.trim,fx+0.55,HB+7.25,z); B(0.04,0.22,0.38,C.lamp,fx+0.69,HB+7.29,z); }
  }
  // gable walls (z faces): exhaust fans, man doors, wall packs
  for(const s of [-1,1]){
    for(const xc of [3, 9]){
      B(1.4, 1.4, 0.2, C.trim, xc, HT-7.0, s*9.1);
      const f = add(cyl(0.55,0.55,0.12,14), C.dark, xc, HT-6.3, s*9.22); f.rotation.x = Math.PI/2;
      for(let k=0;k<3;k++) B(1.2, 0.04, 0.04, C.steel, xc, HT-6.65+k*0.35, s*9.3);
    }
    B(1.0, 2.25, 0.1, C.trim, 11, HB, s*9.06);
    B(0.4,0.3,0.25,C.trim,11,HB+2.6,s*9.15); B(0.3,0.1,0.05,C.lamp,11,HB+2.62,s*9.3);
  }
  // ---- gas-turbine air-inlet filter houses on the roof (one per turbine) ----
  for(const s of [-1,1]){
    const zc = s*4.6, y0 = roofY(3) + 1.3, hh = 4.6, x0 = 3, x1 = 9, xm = 6;
    for(const x of [x0+0.3, x1-0.3]) for(const dz of [-2.3, 2.3]) B(0.3, y0 - roofY(x) + 0.25, 0.3, C.steel, x, roofY(x)-0.25, zc+dz);
    for(const dz of [-2.3,2.3]) B(6, 0.3, 0.3, C.steel, xm, y0-0.3, zc+dz);
    B(2.0, y0-roofY(5)+0.3, 2.2, C.hrsg, 5, roofY(5)-0.3, zc);          // inlet duct down into the turbine
    B(6, hh, 5.2, C.hrsg, xm, y0, zc);
    B(6.2, 0.25, 5.4, C.hrsgRib, xm, y0+hh, zc);
    for(let x=x0+0.75; x<x1; x+=1.5) for(const dz of [-2.62,2.62]) B(0.1, hh, 0.06, C.hrsgRib, x, y0, zc+dz);
    // weather hoods on the front face
    B(0.06, hh-0.6, 4.9, C.dark, x1+0.02, y0+0.3, zc);
    for(let k=0;k<6;k++){ const m = add(new THREE.BoxGeometry(0.75,0.06,5.0), C.hrsgRib, x1+0.3, y0+0.75+k*0.7, zc); m.rotation.z = -0.55; }
    for(const dz of [-2.5,2.5]) B(0.75, hh-0.4, 0.06, C.hrsgRib, x1+0.35, y0+0.2, zc+dz);
    B(5.6, 0.6, 0.07, T, xm, y0+hh-1.0, zc+s*2.64);                    // team band, outer side
    B(5.6, 0.6, 0.07, T, xm, y0+hh-1.0, zc-s*2.64);                    // team band, inner side
    railing([[x0+0.1,zc-2.55],[x1-0.1,zc-2.55],[x1-0.1,zc+2.55],[x0+0.1,zc+2.55],[x0+0.1,zc-2.55]], y0+hh+0.25, C.yellow, R, 1.0, 2.0);
    ladder(x0-0.05, roofY(x0), y0+hh+0.25, zc+s*1.6, 'z');
    // pulse-jet air header and small duct silencer on top
    hcyl(0.15, 5.0, C.galv, xm, y0+hh+0.45, zc, 'x', 8);
    for(const x of [4,8]) B(0.12,0.2,0.12,C.galv,x,y0+hh+0.25,zc);
  }
  // ---- exhaust transition ducts from the hall to each HRSG ----
  for(const s of [-1,1]){
    const g = group(0,0,0); g.rotation.z = Math.PI/2;   // local +y -> world -x, local x -> world y
    frustum([[G+3.0,s*5-1.9],[G+7.4,s*5-1.9],[G+7.4,s*5+1.9],[G+3.0,s*5+1.9]],
            [[G+1.3,s*5-2.75],[G+19.6,s*5-2.75],[G+19.6,s*5+2.75],[G+1.3,s*5+2.75]], 0, 4.05, C.hrsg, g);
    // expansion joint collar and stiffeners on the duct
    B(0.35, 5.0, 4.2, C.hrsgRib, -0.1, G+2.7, s*5);
    for(const t of [0.33,0.66]){ const x = -4*t, yb = G+3.0-1.7*t, yt = G+7.4+12.2*t, w = 3.8+1.7*t;
      B(0.12, yt-yb, w+0.12, C.hrsgRib, x, yb, s*5); }
    // support legs under the duct
    for(const x of [-1.2,-3.0]) for(const dz of [-1.7,1.7]) B(0.25, G+3.0-1.7*(-x/4)-G+0.2, 0.25, C.steel, x, G, s*5+dz);
  }

  // ================= HRSGs, STACKS, PIPE RACK =================
  const HRb = G + 0.12, HRt = HRb + 20;
  for(const s of [-1,1]){
    const zc = s*5, zo = zc + s*2.8, zi = zc - s*2.8;
    B(15.6, 0.12, 6.4, C.concrete, -11.5, G, zc);
    B(15, 20, 5.6, C.hrsg, -11.5, HRb, zc);
    B(15.25, 0.35, 5.85, C.hrsgRib, -11.5, HRt-0.35, zc);
    for(let x=-18.25; x<=-4.7; x+=1.5) for(const f of [zo, zi]){ const sg = Math.sign(f-zc); B(0.14, 19.5, 0.12, C.hrsgRib, x, HRb+0.1, f+sg*0.06); }
    for(const y of [4,8,12,16]) for(const f of [zo, zi]){ const sg = Math.sign(f-zc); B(15, 0.16, 0.14, C.hrsgRib, -11.5, HRb+y, f+sg*0.09); }
    // end walls: stiffeners on the rear face
    for(let z=-2; z<=2.01; z+=1) B(0.12, 19.5, 0.14, C.hrsgRib, -19.06, HRb+0.1, zc+z);
    // outboard structural steel: columns, platforms with grating and handrails
    const cz = zo + s*0.95;
    for(const x of [-18.8,-15.1,-11.5,-7.9,-4.2]) B(0.32, 20.6, 0.32, C.steel, x, HRb, cz);
    for(const y of [6.5, 12.5, 18.5]){
      B(14.9, 0.1, 1.5, C.steel, -11.5, HRb+y, zo+s*0.75);
      B(14.9, 0.25, 0.12, C.steel, -11.5, HRb+y-0.25, zo+s*1.45);
      railing([[-18.95, zo+s*0.02],[-18.95, zo+s*1.47],[-4.05, zo+s*1.47],[-4.05, zo+s*0.02]], HRb+y+0.1);
      for(const x of [-15.1,-7.9]) bar([x, HRb+y-0.25, zo+s*0.1],[x, HRb+y-1.6, cz],0.12,C.steel);   // knee braces
    }
    // ladders between the outboard platforms
    ladder(-17.0, HRb+0.0, HRb+6.6, zo+s*1.25, 'x');
    ladder(-6.2, HRb+6.6, HRb+12.6, zo+s*1.25, 'x');
    ladder(-17.0, HRb+12.6, HRb+18.6, zo+s*1.25, 'x');
    ladder(-5.0, HRb+18.6, HRt+0.1, zo+s*0.6, 'x');
    // roof: handrail, steam drums, safety-valve silencers, vents
    railing([[-18.9, zc-2.75],[-4.1, zc-2.75],[-4.1, zc+2.75],[-18.9, zc+2.75],[-18.9, zc-2.75]], HRt, C.yellow, R, 1.07, 2.2);
    for(const [dx, r, len] of [[-8.5, 0.78, 5.0], [-13.5, 0.55, 4.4]]){
      for(const dz of [-1.4, 1.4]) B(0.7, 0.55, 0.45, C.steel, dx, HRt, zc+dz);
      hcyl(r, len, C.hrsg, dx, HRt+0.4+r, zc, 'z', 16);
      for(const e of [-1,1]){ const h = add(new THREE.SphereGeometry(r,14,8), C.hrsg, dx, HRt+0.4+r, zc+e*len/2); h.scale.z = 0.45; }
      for(const dz of [-1.0, 1.0]){
        Cy(0.1,0.1,1.6,C.pipe,dx,HRt+0.3+2*r,zc+dz,8);
        Cy(0.3,0.3,1.1,C.galv,dx,HRt+1.9+2*r,zc+dz,12);
        Cy(0.18,0.3,0.15,C.galv,dx,HRt+3.0+2*r,zc+dz,12);
      }
      // gauge-glass and level columns on the drum end
      Cy(0.07,0.07,1.2,C.pipe,dx+r*0.7,HRt+0.4,zc+s*(len/2-0.4),6);
    }
    // feedwater / steam piping down the outboard face
    for(const [x,r,m] of [[-10.2,0.22,C.jacket],[-12.6,0.16,C.pipe],[-14.4,0.28,C.jacket]]){
      Cy(r,r,HRt+0.8-HRb-0.5,m,x,HRb+0.5,zo+s*(r+0.12),10);
      B(0.3,0.3,0.3,C.steel,x,HRb+0.2,zo+s*(r+0.12));
      for(const y of [6.5,12.5,18.5]) B(0.12,0.12,r+0.15,C.steel,x,HRb+y-0.6,zo+s*(r+0.12)/2);
    }
    // breeching duct from the HRSG outlet into the stack
    B(2.8, 7.0, 4.4, C.hrsg, -19.8, HRb+12.4, zc);
    B(3.0, 0.25, 4.6, C.hrsgRib, -19.8, HRb+19.4, zc);
    for(const y of [14.2,16.6]) B(3.0,0.14,4.6,C.hrsgRib,-19.8,HRb+y,zc);
    // access doors and sampling ports along the casing base
    for(const x of [-16.5,-12.0,-7.5]){ B(1.0,1.4,0.1,C.hrsgRib,x,HRb+1.5,zo+s*0.06); B(0.16,0.16,0.14,C.steel,x+0.35,HRb+2.2,zo+s*0.14); }
    // blowdown tank at the rear corner
    Cy(0.7,0.7,2.6,C.galv,-18.0,G+0.12,zo+s*2.4,14);
    Cy(0.1,0.1,2.2,C.pipe,-18.0,G+2.72,zo+s*2.4,8);
    rod([-18.0,G+1.6,zo+s*1.7],[-18.0,G+1.6,zo+s*0.05],0.08,C.pipe,6);
  }
  // ---- shared stair tower between the two HRSGs ----
  {
    const xa = -9.4, xb = -5.6, za = 1.25;
    for(const x of [xa, xb]) for(const z of [-za, za]) B(0.25, 20.3, 0.25, C.steel, x, HRb, z);
    const lv = [0, 3.25, 6.5, 9.5, 12.5, 15.5, 18.5];
    for(let k=0;k<lv.length;k++){
      const y = HRb + lv[k];
      const full = [6.5,12.5,18.5].includes(lv[k]);
      if(k>0){ B(0.9, 0.1, full ? 4.4 : 2.5, C.steel, xa+0.3, y-0.1, 0); B(0.9, 0.1, full ? 4.4 : 2.5, C.steel, xb-0.3, y-0.1, 0); }
      if(k < lv.length-1){
        const up = lv[k+1]-lv[k], lane = (k%2) ? 0.6 : -0.6;
        if(k%2) flight(xb-0.75, y, xa+0.75, y+up, lane, 0.95, C.yellow, R, 'x');
        else    flight(xa+0.75, y, xb-0.75, y+up, lane, 0.95, C.yellow, R, 'x');
      }
      if(k>0){ for(const x of [xa-0.1, xb+0.1]) railing([[x, -1.25],[x, 1.25]], y, C.yellow, R, 1.07, 1.3); }
      if(k>0) for(const z of [-za, za]) B(3.8, 0.18, 0.15, C.steel, (xa+xb)/2, y-0.28, z);
    }
    // cross bracing on the outer faces
    for(let k=0;k<6;k++){ const y0 = HRb + lv[k], y1 = HRb + lv[k+1];
      bar([xa, y0, -za-0.05],[xa, y1, za+0.05],0.08,C.steel); }
    ladder(xb-0.3, HRb+18.5, HRt+0.1, 0, 'z');
  }
  // ---- exhaust stacks (40 m) ----
  const stackR = y => 2.1 - 0.1*(y-G-0.6)/39.25;
  for(const s of [-1,1]){
    const zc = s*5, sx = -21.5;
    Cy(2.7, 2.8, 0.6, C.concrete, sx, G, zc, 20);
    Cy(2.0, 2.1, 39.25, C.stack, sx, G+0.6, zc, 24);
    for(let y=5; y<=30; y+=5) Cy(stackR(y)+0.07, stackR(y)+0.07, 0.2, C.hrsgRib, sx, y, zc, 24);
    Cy(2.08, 2.08, 0.5, C.trim, sx, 39.55, zc, 24);
    Cy(1.85, 1.85, 0.07, C.dark, sx, 39.99, zc, 24);                        // open flue
    for(let k=0;k<4;k++){ const a2 = k/4*Math.PI*2; B(0.08, 0.6, 0.5, C.trim, sx+Math.cos(a2)*1.95, 39.3, zc+Math.sin(a2)*1.95).rotation.y = -a2; }
    // team-colour bands near the top (show on every side of the tallest element)
    Cy(stackR(35.5)+0.04, stackR(35.5)+0.04, 1.3, T, sx, 35.5, zc, 24);
    Cy(stackR(33.4)+0.04, stackR(33.4)+0.04, 0.7, T, sx, 33.4, zc, 24);
    // CEMS sampling platform with handrail and brackets
    const py = 24, pr = stackR(py);
    const ring = add(new THREE.RingGeometry(pr-0.05, pr+1.2, 24, 1), C.steel, sx, py, zc); ring.rotation.x = -Math.PI/2;
    const ring2 = add(new THREE.RingGeometry(pr-0.05, pr+1.2, 24, 1), C.steel, sx, py-0.02, zc); ring2.rotation.x = Math.PI/2;
    const tr = add(new THREE.TorusGeometry(pr+1.15, 0.04, 4, 28), C.yellow, sx, py+1.07, zc); tr.rotation.x = Math.PI/2;
    const tr2 = add(new THREE.TorusGeometry(pr+1.15, 0.03, 4, 28), C.yellow, sx, py+0.55, zc); tr2.rotation.x = Math.PI/2;
    for(let k=0;k<12;k++){ const a = k/12*Math.PI*2; B(0.05,1.07,0.05,C.yellow,sx+Math.cos(a)*(pr+1.15),py,zc+Math.sin(a)*(pr+1.15)); }
    for(let k=0;k<8;k++){ const a = (k+0.5)/8*Math.PI*2; bar([sx+Math.cos(a)*(pr+1.1),py-0.02,zc+Math.sin(a)*(pr+1.1)],[sx+Math.cos(a)*(stackR(py-1.4)),py-1.4,zc+Math.sin(a)*(stackR(py-1.4))],0.1,C.steel); }
    for(let k=0;k<4;k++){ const a = k/4*Math.PI*2+0.4; B(0.3,0.3,0.3,C.galv,sx+Math.cos(a)*(pr+0.05),py+1.2,zc+Math.sin(a)*(pr+0.05)); }
    // ladder with cage up the outside of the stack (west face)
    ladder(sx - 2.16, G+0.6, 39.3, zc, 'z', R, true, [-1,0]);
    for(let y=4; y<=38; y+=4.5) B(0.34, 0.08, 0.56, C.steel, sx-stackR(y)-0.1, y, zc);
    // aircraft warning lights on the rim
    for(const a of [0, 2.1, 4.2]){ const x = sx+Math.cos(a)*2.05, z = zc+Math.sin(a)*2.05; B(0.12,0.3,0.12,C.steel,x,40.0,z); B(0.22,0.22,0.22,C.red,x,40.25,z); }
    // stack drain and base access door
    B(1.0, 2.0, 0.2, C.trim, sx+0.6, G+0.6, zc+s*2.02);
  }
  // ---- pipe rack / bridge over the north road ----
  {
    const xs = [-18,-14,-10,-6,-2,2,6,10], za = 9.1, zb = 11.9, top = G+6.3, mid = G+4.6;
    for(const x of xs){
      for(const z of [za, zb]){ B(0.3, 6.3, 0.3, C.steel, x, G, z); B(0.6,0.12,0.6,C.concrete,x,G,z); }
      B(0.25, 0.3, 3.1, C.steel, x, top-0.3, (za+zb)/2);
      B(0.22, 0.25, 3.1, C.steel, x, mid-0.25, (za+zb)/2);
      for(const z of [za, zb]) bar([x, G+3.2, z],[x+(x<0?1.6:-1.6), mid-0.25, z],0.12,C.steel);
    }
    for(const z of [za, zb]) B(28.3, 0.22, 0.2, C.steel, -4, top-0.25, z);
    for(const [z, r, m] of [[9.5,0.3,C.jacket],[10.05,0.22,C.pipe],[10.55,0.18,C.pipe],[11.0,0.3,C.jacket],[11.5,0.14,C.yellow]])
      hcyl(r, 29, m, -4.0, top+r, z, 'x', 10);
    hcyl(0.2, 29, C.pipe, -4.0, mid+0.2, 9.6, 'x', 10);
    hcyl(0.15, 29, C.red, -4.0, mid+0.15, 10.2, 'x', 10);
    B(29, 0.12, 0.9, C.galv, -4.0, mid, 11.2);                                  // cable tray
    // risers from the rack up the north HRSG
    for(const [x, z, r, m] of [[-16.6,9.5,0.3,C.jacket],[-17.6,11.0,0.3,C.jacket]]){
      const y = top + r, yt = HRt - 2.0 - (x+17)*1.5;
      add(new THREE.SphereGeometry(r,10,8), m, x, y, z);
      rod([x, y, z],[x, y, 8.3],r,m,10);
      add(new THREE.SphereGeometry(r,10,8), m, x, y, 8.3);
      rod([x, y, 8.3],[x, yt, 8.3],r,m,10);
      add(new THREE.SphereGeometry(r,10,8), m, x, yt, 8.3);
      rod([x, yt, 8.3],[x, yt, 7.75],r,m,10);
      for(const yy of [9.5, 15.5]) B(0.12,0.12,0.5,C.steel,x,HRb+yy,8.05);
    }
    // branch into the turbine hall
    for(const [z, r, m] of [[9.5,0.3,C.jacket],[10.05,0.22,C.pipe]]){ rod([4.5, top+r, z],[4.5, top+r, 8.95], r, m, 10); }
  }
  // ---- main steam lines from each HRSG drum over to the turbine hall ----
  for(const s of [-1,1]){
    const z = s*2.9, r = 0.32, y = HRt + 0.75, yd = HT - 1.6;
    B(0.4, 0.75, 0.4, C.steel, -6.0, HRt, z);
    rod([-8.5, y, z],[-0.7, y, z], r, C.jacket, 12);
    add(new THREE.SphereGeometry(r,12,8), C.jacket, -0.7, y, z);
    rod([-0.7, y, z],[-0.7, yd, z], r, C.jacket, 12);
    add(new THREE.SphereGeometry(r,12,8), C.jacket, -0.7, yd, z);
    rod([-0.7, yd, z],[0.05, yd, z], r, C.jacket, 12);
    B(0.12, 1.0, 1.0, C.trim, 0.0, yd-0.5, z);                       // wall sleeve
    const db = G + 7.4 + 12.2*(2.4/4);                                // duct top under the support
    B(0.22, y - db + 0.1, 0.22, C.steel, -2.4, db - 0.2, z);
    B(0.7, 0.12, 0.7, C.steel, -2.4, y - r - 0.12, z);
  }

  // ================= MECHANICAL-DRAFT COOLING TOWER (4 cells) =================
  const CX0 = -11.6, CX1 = 12.0, CZ0 = 12.2, CZ1 = 19.2, nC = 4, cw = (CX1-CX0)/nC, cxm = (CX0+CX1)/2, czm = (CZ0+CZ1)/2, cdep = CZ1-CZ0;
  B(CX1-CX0+0.4, 1.0, cdep+0.4, C.concrete, cxm, G, czm);            // cold-water basin
  const cb = G + 1.0, deck = cb + 7.4, dk = deck + 0.3;
  B(CX1-CX0-0.2, 7.4, cdep-1.0, C.ctDark, cxm, cb, czm);              // fill pack behind the louvres
  B(CX1-CX0+0.2, 0.3, cdep+0.2, C.ct, cxm, deck, czm);                // fan deck
  B(CX1-CX0+0.3, 0.12, cdep+0.3, C.ctDark, cxm, deck-0.12, czm);
  for(const f of [-1,1]){
    const zf = czm + f*cdep/2;
    for(let i=0;i<=nC;i++) B(0.36, 7.4, 0.36, C.ct, CX0+i*cw, cb, zf - f*0.18);
    for(let i=0;i<nC;i++){
      const xm = CX0 + (i+0.5)*cw;
      for(let k=0;k<9;k++){ const m = add(new THREE.BoxGeometry(cw-0.36, 0.05, 0.55), C.louvre, xm, cb+0.35+k*0.46, zf - f*0.25); m.rotation.x = f*0.7; }
      B(cw-0.36, 0.14, 0.2, C.ctDark, xm, cb+4.2, zf - f*0.12);
      B(cw-0.36, 3.0, 0.14, C.ct, xm, cb+4.4, zf - f*0.07);
      for(const dx of [-cw/4, 0, cw/4]) B(0.08, 3.0, 0.07, C.ctDark, xm+dx, cb+4.4, zf + f*0.03);
    }
  }
  for(const e of [-1,1]){
    const xe = e<0 ? CX0-0.1 : CX1+0.1;
    B(0.25, 7.4, cdep, C.ct, xe, cb, czm);
    for(const dz of [-2.2, 0, 2.2]) B(0.07, 7.4, 0.08, C.ctDark, xe+e*0.15, cb, czm+dz);
  }
  railing([[CX0-0.05, CZ1-0.65],[CX0-0.05, CZ0+0.05],[CX1+0.05, CZ0+0.05],[CX1+0.05, CZ1-0.05],[CX0-0.05, CZ1-0.05]], dk, C.yellow, R, 1.07, 2.0);
  // fan stacks with fans, gearboxes and motors
  const shroudM = paint(0x8b9aa2, {side:THREE.DoubleSide});
  for(let i=0;i<nC;i++){
    const xm = CX0 + (i+0.5)*cw;
    add(new THREE.CylinderGeometry(2.75, 2.45, 2.8, 28, 1, true), shroudM, xm, dk+1.4, czm);
    const r1 = add(new THREE.TorusGeometry(2.48, 0.12, 4, 28), C.ctDark, xm, dk+0.1, czm); r1.rotation.x = Math.PI/2;
    const r2 = add(new THREE.TorusGeometry(2.76, 0.07, 4, 28), C.ctDark, xm, dk+2.8, czm); r2.rotation.x = Math.PI/2;
    add(new THREE.CylinderGeometry(2.76, 2.73, 0.4, 28, 1, true), T, xm, dk+2.4, czm);   // team ring on each fan stack
    for(let k=0;k<6;k++){ const a = k/6*Math.PI*2; B(0.1, 2.7, 0.1, C.ctDark, xm+Math.cos(a)*2.62, dk+0.05, czm+Math.sin(a)*2.62); }
    B(4.9, 0.3, 0.3, C.steel, xm, dk+0.25, czm);
    B(0.3, 0.3, 4.9, C.steel, xm, dk+0.25, czm);
    B(0.8, 0.6, 0.8, C.dark, xm, dk+0.55, czm);
    Cy(0.45, 0.45, 0.35, C.dark, xm, dk+1.15, czm, 12);
    Cy(0.2, 0.25, 0.15, C.galv, xm, dk+1.5, czm, 10);
    for(let k=0;k<6;k++){
      const g = group(xm, dk+1.33, czm); g.rotation.y = k/6*Math.PI*2 + i*0.3;
      const b = add(new THREE.BoxGeometry(2.0, 0.04, 0.42), C.galv, 1.4, 0, 0, g); b.rotation.x = 0.28;
    }
    // drive motor outside the stack, shaft through the wall
    B(0.9, 0.65, 0.7, C.steel, xm, dk, czm-3.05);
    hcyl(0.3, 0.8, C.steel, xm, dk+0.4, czm-3.05, 'z', 10);
    rod([xm, dk+0.4, czm-2.65],[xm, dk+0.85, czm-0.4], 0.06, C.galv, 6);
    // deck access hatch and vibration switch box
    B(0.9, 0.12, 0.9, C.ctDark, xm+cw*0.33, dk, czm+3.0);
    B(0.3, 0.4, 0.2, C.galv, xm-0.6, dk, czm-3.05);
  }
  // hot-water risers onto the deck and the distribution header
  for(const x of [0, 8]){
    Cy(0.42, 0.42, dk+0.9-G, C.pipe, x, G, 11.85, 14);
    add(new THREE.SphereGeometry(0.42,12,8), C.pipe, x, dk+0.9, 11.85);
    rod([x, dk+0.9, 11.85],[x, dk+0.9, 12.75], 0.42, C.pipe, 14);
    add(new THREE.SphereGeometry(0.42,12,8), C.pipe, x, dk+0.9, 12.75);
    rod([x, dk+0.9, 12.75],[x, dk+0.35, 12.75], 0.42, C.pipe, 14);
    for(const y of [cb+2.5, cb+5.5]) B(0.25, 0.25, 0.5, C.steel, x, y, 12.2);
    B(1.2, 0.6, 1.2, C.concrete, x, G, 11.85);
  }
  hcyl(0.3, CX1-CX0-0.6, C.pipe, cxm, dk+0.32, 12.75, 'x', 10);
  for(let x=CX0+1; x<CX1; x+=3) B(0.15, 0.2, 0.4, C.steel, x, dk, 12.75);
  // switchback stair up the west end
  {
    const l1 = -12.15, l2 = -12.95, y1 = G+4.4;
    flight(19.0, G, 14.7, y1, l1, 0.75, C.yellow, R, 'z');
    B(1.6, 0.1, 0.9, C.steel, -12.55, y1-0.1, 14.25);
    for(const x of [-13.3,-11.8]) for(const z of [13.85, 14.65]) B(0.12, y1-0.1-G, 0.12, C.steel, x, G, z);
    flight(14.7, y1, 18.6, dk, l2, 0.75, C.yellow, R, 'z');
    B(1.6, 0.1, 0.8, C.steel, -12.55, dk-0.1, 19.0);
    for(const z of [18.65, 19.35]) B(0.12, dk-0.1-G, 0.12, C.steel, -13.3, G, z);
    railing([[-13.35, 13.8],[-11.75, 13.8]], y1, C.yellow, R, 1.0, 1.0);
    railing([[-13.35, 18.65],[-13.35, 19.4],[-11.8, 19.4]], dk, C.yellow, R, 1.0, 1.0);
    bar([-13.3, G+0.2, 14.65],[-13.3, y1-0.2, 18.6], 0.08, C.steel);
  }
  // basin sump, make-up line and blowdown on the east end
  B(1.6, 0.9, 2.4, C.concrete, CX1+0.9, G, 14.5);
  hcyl(0.22, 1.6, C.pipe, CX1+0.9, G+1.1, 15.4, 'x', 8);
  Cy(0.1, 0.1, 1.2, C.pipe, CX1+1.3, G+0.9, 13.9, 6);

  // ================= WATER TANKS + PUMPS (northwest corner) =================
  function tank(x, z, r, h, la, cage){
    Cy(r+0.25, r+0.25, 0.3, C.concrete, x, G, z, 24);
    Cy(r, r, h, C.tank, x, G+0.3, z, 28);
    const top = G + 0.3 + h;
    Cy(0.3, r+0.06, r*0.2, C.tank, x, top, z, 28);
    Cy(r+0.06, r+0.06, 0.18, C.hrsgRib, x, top-0.18, z, 28);
    for(const t of [0.33, 0.66]) Cy(r+0.04, r+0.04, 0.1, C.hrsgRib, x, G+0.3+h*t, z, 28);
    Cy(0.22, 0.22, 0.5, C.galv, x, top+r*0.2-0.05, z, 10);                           // roof vent
    Cy(0.32, 0.25, 0.18, C.galv, x, top+r*0.2+0.45, z, 10);
    const lx = x + Math.cos(la)*(r+0.08), lz = z + Math.sin(la)*(r+0.08);
    const ax = Math.abs(Math.cos(la)) > 0.7 ? 'z' : 'x';
    ladder(lx, G+0.3, top+1.0, lz, ax, R, cage, [Math.cos(la), Math.sin(la)]);
    const arc = []; for(let k=-3;k<=3;k++){ const a = la + k*0.16; arc.push([x+Math.cos(a)*(r-0.15), z+Math.sin(a)*(r-0.15)]); }
    railing(arc, top+0.02, C.yellow, R, 1.0, 0.5);
    // manway and nozzles near the base
    const ma = la + 1.6, mx = x + Math.cos(ma)*r, mz = z + Math.sin(ma)*r;
    const mw = add(cyl(0.38,0.38,0.25,12), C.tank, mx, G+1.0, mz); mw.quaternion.setFromUnitVectors(UP, new THREE.Vector3(Math.cos(ma),0,Math.sin(ma)));
    const nz = add(cyl(0.14,0.14,0.4,8), C.pipe, x+Math.cos(ma+0.9)*(r+0.15), G+0.7, z+Math.sin(ma+0.9)*(r+0.15)); nz.quaternion.setFromUnitVectors(UP, new THREE.Vector3(Math.cos(ma+0.9),0,Math.sin(ma+0.9)));
    return top;
  }
  const shell = (cx, cz, r, tx, tz) => { const d = Math.hypot(tx-cx, tz-cz); return [cx + (tx-cx)/d*r, cz + (tz-cz)/d*r]; };
  tank(-21.3, 15.3, 2.8, 9.0, 0.0, true);          // raw / fire-water tank
  tank(-15.9, 16.4, 2.0, 7.0, Math.PI*0.75, false); // demineralised water tank
  // transfer pumps on a pad between the tanks and the road
  B(3.0, 0.15, 1.2, C.concrete, -16.6, G, 13.0);
  for(const px of [-17.5, -15.7]){
    B(1.3, 0.22, 0.6, C.steel, px, G+0.15, 13.0);
    const pc = add(cyl(0.3,0.3,0.32,12), C.red, px+0.35, G+0.67, 13.0); pc.rotation.x = Math.PI/2;
    hcyl(0.22, 0.6, C.steel, px-0.25, G+0.6, 13.0, 'x', 10);
    Cy(0.1, 0.1, 0.5, C.pipe, px+0.35, G+0.85, 13.0, 8);
  }
  { const [sx, sz] = shell(-21.3, 15.3, 2.8, -17.6, 13.0);
    rod([sx, G+0.6, sz],[-17.0, G+0.6, 13.4], 0.12, C.pipe, 8);
    rod([-17.0, G+0.6, 13.4],[-15.2, G+0.6, 13.4], 0.12, C.pipe, 8);
    rod([-15.35, G+1.35, 13.0],[-15.35, G+1.35, 11.85], 0.1, C.pipe, 8);
    rod([-17.15, G+1.35, 13.0],[-15.35, G+1.35, 13.0], 0.1, C.pipe, 8);
    rod([-15.35, G+1.35, 11.85],[-15.35, G+4.75, 11.85], 0.1, C.pipe, 8);
    rod([-15.35, G+4.75, 11.85],[-15.35, G+4.75, 10.2], 0.1, C.pipe, 8);
    const [dx, dz] = shell(-15.9, 16.4, 2.0, -16.0, 13.0);
    rod([dx, G+0.6, dz],[-16.0, G+0.6, 13.4], 0.1, C.pipe, 8);
  }

  // ================= STEP-UP TRANSFORMERS + SWITCHYARD (south side) =================
  const XB = [1.5, 6, 10.5], TZ = -12.4;
  for(const xb of XB){
    B(4.2, 0.2, 3.8, C.concrete, xb, G, TZ);
    for(const s of [-1,1]){ B(4.2, 0.3, 0.15, C.concrete, xb, G+0.2, TZ+s*1.825); B(0.15, 0.3, 3.5, C.concrete, xb+s*2.025, G+0.2, TZ); }
    B(2.4, 3.0, 1.8, C.xfmr, xb, G+0.25, TZ, R, 0.06);
    B(2.6, 0.15, 2.0, C.xfmrDark, xb, G+3.25, TZ);
    for(const s of [-1,1]){
      for(let k=0;k<6;k++) B(0.6, 2.3, 0.05, C.xfmr, xb+s*1.5, G+0.6, TZ-0.6+k*0.24);
      for(const y of [G+0.7, G+2.8]){ hcyl(0.07, 1.45, C.xfmrDark, xb+s*1.5, y, TZ, 'z', 6); hcyl(0.07, 0.32, C.xfmrDark, xb+s*1.28, y, TZ, 'x', 6); }
    }
    for(const dx of [-0.7, 0.7]) B(0.12, 0.42, 0.12, C.xfmrDark, xb+dx, G+3.4, TZ+0.55);
    hcyl(0.32, 1.9, C.xfmr, xb, G+4.1, TZ+0.55, 'x', 12);
    for(const k of [0,1,2]) insul(xb+(k-1)*0.75, G+3.4, TZ-0.5, 1.8, 0.16, C.porcelain, R, 6);
    insul(xb+0.9, G+3.4, TZ+0.2, 0.7, 0.1, C.porcelain, R, 3);              // neutral bushing
    B(0.7, 1.0, 0.36, C.xfmrDark, xb+0.55, G+0.8, TZ-1.08);                  // control cabinet
    B(0.12, 0.5, 0.05, C.white, xb-0.6, G+1.6, TZ-0.92);                     // nameplate
    // isolated-phase bus duct into the turbine hall
    B(1.6, 0.7, 2.5, C.xfmrDark, xb, G+2.4, -10.25);
    for(const dx of [-0.6, 0.6]) B(0.14, 2.4, 0.14, C.steel, xb+dx, G, -10.2);
    B(1.8, 0.9, 0.12, C.xfmrDark, xb, G+2.3, -9.06);
  }
  for(const x of [3.75, 8.25]) B(0.3, 5.6, 4.0, C.concrete, x, G, -12.2);   // fire walls
  // switchyard inner fence (shares the south perimeter fence)
  fenceRun(-8.6, -14.55, 13.6, -14.55, 2.2, false);
  fenceRun(-8.6, -14.55, -8.6, -FZ, 2.2, false);
  fenceRun(13.6, -14.55, 13.6, -FZ, 2.2, false);
  B(21.9, 0.04, 5.0, paint(0xb3afa6), 2.5, G, -17.15);                      // crushed-rock yard surface
  // lattice gantries carrying the strung bus
  const PZ = [-15.75, -17.1, -18.45];
  function gantry(x, H){
    for(const z of [-14.95, -19.3]){ B(1.0, 0.3, 1.0, C.concrete, x, G, z); lattice([x, G+0.3, z],[x, G+H, z], 0.6, 1.0, C.galv, R, 0.07); }
    lattice([x, G+H+0.3, -14.65],[x, G+H+0.3, -19.6], 0.6, 0.8, C.galv, R, 0.07);
    for(const z of PZ){
      Cy(0.04, 0.04, 0.9, C.galv, x, G+H-0.9, z, 6);
      for(let k=0;k<5;k++) Cy(0.13, 0.13, 0.05, C.porcelain, x, G+H-0.8+k*0.16, z, 8);
    }
  }
  gantry(-5.5, 12); gantry(3.75, 9); gantry(12.9, 9);
  for(const z of [-14.95, -19.3]) bar([-5.5, G+12.6, z],[-5.5, G+14.2, z], 0.1, C.galv);   // shield-wire peaks
  const busY = x => x <= 3.75 ? G+11.1 - 3*(x+5.5)/9.25 : G+8.1;
  const wire = (a,b) => rod(a, b, 0.035, C.galv, 4);
  for(const z of PZ){ wire([-5.5, G+11.1, z],[3.75, G+8.1, z]); wire([3.75, G+8.1, z],[12.9, G+8.1, z]); }
  // bays: dead-tank breaker, disconnect switch, connections
  for(const xb of XB){
    // breaker
    B(3.2, 0.15, 1.4, C.concrete, xb, G, -16.2);
    for(const dx of [-1.35, 1.35]) for(const dz of [-0.5, 0.5]) B(0.12, 1.6, 0.12, C.galv, xb+dx, G+0.15, -16.2+dz);
    for(const dz of [-0.5, 0.5]) B(2.9, 0.15, 0.12, C.galv, xb, G+1.6, -16.2+dz);
    B(0.55, 1.1, 1.12, C.xfmrDark, xb+1.65, G+0.4, -16.2);
    for(const k of [0,1,2]){
      const dx = (k-1)*0.95, x = xb+dx;
      hcyl(0.32, 1.3, C.galv, x, G+2.05, -16.2, 'z', 10);
      for(const sg of [-1,1]){
        const g = group(x, G+2.25, -16.2+sg*0.35); g.rotation.x = sg*0.35;
        insul(0, 0, 0, 1.5, 0.13, C.porcelain, g, 5);
      }
      // disconnect switch phase
      B(0.15, 0.15, 0.95, C.galv, x, G+2.9, -18.4);
      for(const dz of [-0.35, 0.35]) insul(x, G+3.05, -18.4+dz, 1.1, 0.12, C.polymer, R, 4);
      bar([x, G+4.27, -18.05],[x, G+4.27, -18.75], 0.06, C.galv);
      // conductors: transformer bushing -> breaker -> disconnect -> bus
      wire([xb+(k-1)*0.75, G+5.32, TZ-0.5],[x, G+3.77, -15.28]);
      wire([x, G+3.77, -17.12],[x, G+4.27, -18.05]);
      wire([x, G+4.27, -18.75],[x, busY(x)-0.02, PZ[k]]);
    }
    for(const dx of [-1.4, 1.4]) B(0.25, 2.6, 0.25, C.galv, xb+dx, G, -18.4);
    B(3.1, 0.3, 0.3, C.galv, xb, G+2.6, -18.4);
    B(0.3, 0.4, 0.2, C.xfmrDark, xb-1.4, G+1.0, -18.2);                     // switch operating box
    Cy(0.03, 0.03, 1.6, C.galv, xb-1.4, G+1.4, -18.25, 4);
  }
  // relay / control house in the switchyard
  B(3.2, 3.0, 2.4, paint(0xc9c4b4), -2.0, G, -18.3);
  B(3.4, 0.15, 2.6, C.trim, -2.0, G+3.0, -18.3);
  B(0.9, 2.1, 0.08, C.trim, -2.0, G, -17.08);
  B(0.8, 0.7, 0.6, C.galv, -3.0, G+3.15, -18.3);                             // rooftop A/C
  B(0.5, 0.3, 0.3, C.trim, -2.0, G+2.4, -17.0);

  // ================= TRANSMISSION TOWER (lines leave the plant) =================
  {
    const tx = -17, tz = -15.3;
    const ys = [G+0.5, 3.4, 6.3, 9.2, 12.1, 15.0, 17.6, 19.6, 21.0];
    const hw = y => y >= 17.6 ? 0.85 : 2.1 - 1.25*(y-G-0.5)/(17.6-G-0.5);
    const cor = (y) => [[1,1],[1,-1],[-1,-1],[-1,1]].map(([i,j]) => [tx+i*hw(y), y, tz+j*hw(y)]);
    for(const [i,j] of [[1,1],[1,-1],[-1,-1],[-1,1]]) Cy(0.45, 0.5, 0.6, C.concrete, tx+i*2.1, G, tz+j*2.1, 10);
    for(let r=0;r<ys.length;r++){
      const c = cor(ys[r]);
      for(let k=0;k<4;k++) bar(c[k], c[(k+1)%4], 0.07, C.galv);
      if(r < ys.length-1){
        const d = cor(ys[r+1]);
        for(let k=0;k<4;k++){ bar(c[k], d[k], 0.14, C.galv); bar(c[k], d[(k+1)%4], 0.06, C.galv); bar(c[(k+1)%4], d[k], 0.06, C.galv); }
      }
    }
    lattice([tx, 21.45, tz-4.2],[tx, 21.45, tz+4.2], 0.9, 1.05, C.galv, R, 0.07);
    for(const zp of [tz-2.6, tz+2.6]){
      for(const [i,j] of [[1,1],[1,-1],[-1,-1],[-1,1]]) bar([tx+i*0.45, 21.9, zp+j*0.45],[tx, 24.2, zp], 0.07, C.galv);
      B(0.2, 0.2, 0.2, C.galv, tx, 24.1, zp);
    }
    const TZs = [tz-3.9, tz, tz+3.9];
    for(const z of TZs){
      B(0.95, 0.08, 0.08, C.galv, tx, 20.96, z);
      Cy(0.04, 0.04, 1.4, C.galv, tx, 19.6, z, 6);
      for(let k=0;k<7;k++) Cy(0.14, 0.14, 0.05, C.polymer, tx, 19.75+k*0.17, z, 8);
    }
    // phase conductors and shield wires to the line gantry
    wire([tx, 19.6, TZs[0]],[-5.5, G+11.1, PZ[2]]);
    wire([tx, 19.6, TZs[1]],[-5.5, G+11.1, PZ[1]]);
    wire([tx, 19.6, TZs[2]],[-5.5, G+11.1, PZ[0]]);
    rod([tx, 24.2, tz+2.6],[-5.5, G+14.2, -14.95], 0.02, C.galv, 3);
    rod([tx, 24.2, tz-2.6],[-5.5, G+14.2, -19.3], 0.02, C.galv, 3);
    // anti-climb guard and warning sign
    for(const c of cor(4.0)) B(0.5, 0.05, 0.5, C.galv, c[0], 4.0, c[2]);
    B(0.04, 0.45, 0.35, C.white, tx+hw(3.0)+0.05, 3.0, tz);
  }

  // ================= FUEL-GAS METERING YARD (southwest corner) =================
  {
    const hx = -21.4;
    B(3.9, 0.15, 8.4, C.concrete, -22.35, G, -14.4);
    hcyl(0.18, 6.3, C.yellow, hx, G+0.95, -15.15, 'z', 10);
    for(let z=-17.8; z<=-12.4; z+=1.8){ B(0.15, 0.65, 0.15, C.steel, hx, G+0.15, z); B(0.5, 0.1, 0.15, C.steel, hx, G+0.75, z); }
    Cy(0.18, 0.18, 0.95, C.yellow, hx, G+0.15, -18.3, 10);
    add(new THREE.SphereGeometry(0.18,10,8), C.yellow, hx, G+0.95, -18.3);
    B(0.45, 0.45, 0.45, C.steel, hx, G+0.75, -17.3);
    const hwm = add(new THREE.TorusGeometry(0.25, 0.03, 4, 12), C.red, hx, G+1.45, -17.3); hwm.rotation.x = Math.PI/2;
    Cy(0.03, 0.03, 0.3, C.steel, hx, G+1.2, -17.3, 4);
    for(const vz of [-16.6, -14.4]){
      for(const [dx,dz] of [[0.35,0],[-0.2,0.3],[-0.2,-0.3]]) B(0.1, 0.6, 0.1, C.steel, -23.3+dx, G+0.15, vz+dz);
      Cy(0.5, 0.5, 2.4, C.white, -23.3, G+0.7, vz, 14);
      const d = add(new THREE.SphereGeometry(0.5,14,8), C.white, -23.3, G+3.1, vz); d.scale.y = 0.5;
      rod([-22.85, G+0.95, vz],[hx, G+0.95, vz], 0.12, C.yellow, 8);
      rod([-22.85, G+2.6, vz],[hx, G+2.6, vz], 0.12, C.yellow, 8);
      rod([hx, G+2.6, vz],[hx, G+1.1, vz], 0.12, C.yellow, 8);
      Cy(0.06, 0.06, 0.4, C.pipe, -23.3, G+3.3, vz, 6);
    }
    hcyl(0.55, 2.4, C.white, -23.0, G+1.3, -12.0, 'z', 14);
    for(const z of [-12.8, -11.2]) B(0.8, 0.7, 0.3, C.steel, -23.0, G+0.15, z);
    Cy(0.15, 0.15, 2.2, C.steel, -23.0, G+1.75, -12.6, 8);
    Cy(0.22, 0.15, 0.2, C.steel, -23.0, G+3.95, -12.6, 8);
    rod([-22.45, G+0.95, -12.4],[hx, G+0.95, -12.4], 0.12, C.yellow, 8);
    // vent stack
    Cy(0.09, 0.09, 6.0, C.pipe, -24.0, G+0.15, -15.4, 8);
    B(0.3, 0.3, 0.3, C.concrete, -24.0, G+0.15, -15.4);
    rod([-24.0, G+1.2, -15.4],[-23.75, G+1.2, -15.4], 0.06, C.pipe, 6);
    // analyser shelter
    B(1.3, 2.3, 1.2, C.white, -23.4, G, -18.4);
    B(1.5, 0.12, 1.4, C.trim, -23.4, G+2.3, -18.4);
    B(0.08, 1.9, 0.7, C.trim, -22.73, G, -18.4);
    // fuel-gas line to the turbine hall, on concrete sleepers
    add(new THREE.SphereGeometry(0.18,10,8), C.yellow, hx, G+0.95, -12.0);
    rod([hx, G+0.95, -12.0],[-1.5, G+0.95, -12.0], 0.18, C.yellow, 10);
    add(new THREE.SphereGeometry(0.18,10,8), C.yellow, -1.5, G+0.95, -12.0);
    rod([-1.5, G+0.95, -12.0],[-1.5, G+0.95, -8.4], 0.18, C.yellow, 10);
    add(new THREE.SphereGeometry(0.18,10,8), C.yellow, -1.5, G+0.95, -8.4);
    rod([-1.5, G+0.95, -8.4],[0.05, G+0.95, -8.4], 0.18, C.yellow, 10);
    for(let x=-19; x<=-2.5; x+=3) B(0.4, 0.8, 0.5, C.concrete, x, G, -12.0);
    for(const z of [-10.5]) B(0.5, 0.8, 0.4, C.concrete, -1.5, G, z);
    B(0.5, 0.5, 0.5, C.steel, -6.8, G+0.7, -12.0);
    const hw2 = add(new THREE.TorusGeometry(0.28, 0.03, 4, 12), C.red, -6.8, G+1.55, -12.0); hw2.rotation.x = Math.PI/2;
    Cy(0.03, 0.03, 0.35, C.steel, -6.8, G+1.2, -12.0, 4);
  }

  // ================= ADMIN / CONTROL OFFICE (brick, flat roof) =================
  {
    const x0 = 16, x1 = 23, z0 = 8, z1 = 18.6, xm = (x0+x1)/2, zm = (z0+z1)/2, w = x1-x0, d = z1-z0, wb = G+0.15, wt = wb+4.4;
    B(w+0.4, 0.15, d+0.4, C.concrete, xm, G, zm);
    B(w, 4.4, d, C.brick, xm, wb, zm);
    B(w+0.06, 0.45, d+0.06, C.concrete, xm, wb, zm);                       // concrete base course
    B(w-0.4, 0.05, d-0.4, C.membrane, xm, wt, zm);
    for(const s of [-1,1]){ B(w, 0.55, 0.25, C.brick, xm, wt, zm+s*(d/2-0.125)); B(0.25, 0.55, d-0.5, C.brick, xm+s*(w/2-0.125), wt, zm); }
    B(w+0.1, 0.1, 0.35, C.concrete, xm, wt+0.55, z0+0.125); B(w+0.1, 0.1, 0.35, C.concrete, xm, wt+0.55, z1-0.125);
    for(const s of [-1,1]) B(0.35, 0.1, d-0.5, C.concrete, xm+s*(w/2-0.125), wt+0.55, zm);
    // team-colour fascia bands along both long walls and on the short walls
    for(const s of [-1,1]){
      for(let k=0;k<4;k++) B(0.06, 0.45, 2.3, T, xm+s*(w/2+0.03), wt-0.75, z0+1.3+k*2.67);
      for(const xc of [x0+1.75, x1-1.75]) B(2.6, 0.45, 0.06, T, xc, wt-0.75, zm+s*(d/2+0.03));
    }
    // windows: frame, glass, sill, head
    function win(x, z, face, ww=1.6, hh=1.5, y=wb+1.0){
      const ax = face==='x';
      const sg = ax ? Math.sign(x-xm) : Math.sign(z-zm);
      const o = (t) => ax ? [x+sg*t, z] : [x, z+sg*t];
      let p = o(0.03); B(ax?0.08:ww+0.16, hh+0.16, ax?ww+0.16:0.08, C.trim, p[0], y-0.08, p[1]);
      p = o(0.06); B(ax?0.04:ww, hh, ax?ww:0.04, C.glass, p[0], y, p[1]);
      p = o(0.08); B(ax?0.04:0.06, hh, ax?0.06:0.04, C.trim, p[0], y, p[1]);
      p = o(0.1);  B(ax?0.2:ww+0.3, 0.08, ax?ww+0.3:0.2, C.concrete, p[0], y-0.16, p[1]);
      p = o(0.04); B(ax?0.08:ww+0.4, 0.2, ax?ww+0.4:0.08, C.concrete, p[0], y+hh+0.12, p[1]);
    }
    for(const z of [9.6, 12.0, 14.6, 17.0]) win(x1, z, 'x');
    for(const z of [10.0, 13.3, 16.6]) win(x0, z, 'x');
    for(const x of [17.2, 21.8]) win(x, z0, 'z');
    for(const x of [17.6, 21.4]) win(x, z1, 'z');
    // main entrance: aluminium storefront and team-colour canopy facing the car park
    B(3.2, 2.9, 0.1, C.trim, 19.5, wb, z0-0.04);
    B(3.0, 2.7, 0.06, C.glass, 19.5, wb, z0-0.08);
    for(const dx of [-1.0, 0, 1.0]) B(0.07, 2.7, 0.08, C.trim, 19.5+dx, wb, z0-0.1);
    B(3.0, 0.07, 0.08, C.trim, 19.5, wb+2.15, z0-0.1);
    for(const dx of [-0.3, 0.3]) B(0.04, 0.5, 0.05, C.galv, 19.5+dx, wb+0.9, z0-0.14);
    B(4.2, 0.25, 1.8, T, 19.5, wb+3.0, z0-0.9);
    B(4.3, 0.08, 1.9, C.trim, 19.5, wb+2.95, z0-0.9);
    for(const dx of [-1.9, 1.9]) Cy(0.08, 0.08, 2.85, C.trim, 19.5+dx, G+0.15, z0-1.6, 8);
    for(const dx of [-1.2, 1.2]){ B(0.12,0.08,0.12,C.lamp,19.5+dx,wb+2.92,z0-0.9); }
    B(4.2, 0.12, 1.2, C.concrete, 19.5, G, z0-0.6);                           // stoop
    // sign blank on the front wall + address panel
    B(0.08, 0.9, 3.4, C.white, x1+0.06, wb+2.75, 13.3);
    B(0.1, 0.12, 3.5, C.trim, x1+0.07, wb+2.63, 13.3); B(0.1, 0.12, 3.5, C.trim, x1+0.07, wb+3.65, 13.3);
    B(0.1, 0.5, 1.6, T, x1+0.1, wb+2.95, 13.3);
    // service door + wall packs + downspouts
    B(1.0, 2.2, 0.08, C.trim, 21.8, wb, z1+0.04);
    B(1.3, 0.08, 0.7, C.trim, 21.8, wb+2.5, z1+0.35);
    for(const [x,z] of [[x1+0.12, 9.0],[x1+0.12, 17.6],[x0-0.12, 11.6],[x0-0.12, 15.0]]){ B(0.2,0.25,0.3,C.trim,x,wb+3.1,z); B(0.06,0.12,0.24,C.lamp,x+Math.sign(x-xm)*0.1,wb+3.1,z); }
    for(const z of [z0+0.4, z1-0.4]){ B(0.14, 4.6, 0.14, C.trim, x0-0.1, wb, z); B(0.4, 0.2, 0.3, C.trim, x0-0.05, wt-0.1, z); }
    // rooftop units, hatch, vents
    for(const [x,z] of [[18.2, 11.0],[20.8, 15.6]]){
      B(1.6, 0.15, 2.2, C.steel, x, wt+0.05, z);
      B(1.5, 1.0, 2.0, paint(0xbfc2bd), x, wt+0.2, z, R, 0.04);
      for(let k=0;k<5;k++) B(0.04, 0.7, 0.08, C.steel, x+0.77, wt+0.35, z-0.8+k*0.4);
      Cy(0.45, 0.45, 0.08, C.dark, x, wt+1.2, z-0.4, 14);
      Cy(0.05, 0.05, 0.08, C.galv, x, wt+1.28, z-0.4, 6);
      B(0.4, 0.4, 0.4, C.steel, x-0.4, wt+0.05, z+1.25);
    }
    B(0.9, 0.35, 0.9, C.trim, 21.5, wt+0.05, 9.6);
    for(const [x,z] of [[17.3,16.8],[19.6,9.4],[22.0,12.5]]) Cy(0.06, 0.06, 0.45, C.dark, x, wt+0.05, z, 6);
    ladder(x0-0.12, G+0.15, wt+0.9, 17.6, 'z');
    // satellite dish and antenna mast on the roof
    Cy(0.04, 0.04, 2.2, C.galv, 17.0, wt+0.05, 9.0, 6);
    const dish = add(cyl(0.42, 0.3, 0.1, 14), C.white, 17.0, wt+1.2, 9.4); dish.rotation.x = 1.1;
    rod([17.0, wt+1.0, 9.0],[17.0, wt+1.2, 9.35], 0.03, C.galv, 4);
  }
  // sidewalk, lawn trees and shrubs, flagpole with team banner
  B(4.0, 0.12, 2.0, C.concrete, 19.5, G+0.03, 6.4);
  for(const z of [9.2, 10.6, 12.0, 14.6, 16.0, 17.4]){ const b = add(new THREE.IcosahedronGeometry(0.45, 0), paint(0x3f5e2c), 23.6, G+0.45, z); b.scale.y = 0.8; }
  function tree(x, z, h=5.5, r=1.4){
    Cy(0.12, 0.16, h*0.5, paint(0x5a4632), x, G, z, 7);
    const c = add(new THREE.IcosahedronGeometry(r, 1), paint(0x4a6a32), x, G+h*0.5+r*0.75, z); c.scale.y = 1.15;
    const c2 = add(new THREE.IcosahedronGeometry(r*0.7, 1), paint(0x55783a), x+r*0.35, G+h*0.5+r*1.35, z-r*0.2);
  }
  tree(23.7, 18.4, 5.5, 1.0); tree(23.7, 8.4, 5.0, 0.9);
  {
    const fx = 23.75, fz = 13.3;
    Cy(0.35, 0.4, 0.25, C.concrete, fx, G+0.06, fz, 10);
    Cy(0.05, 0.08, 9.0, C.galv, fx, G+0.3, fz, 8);
    add(new THREE.SphereGeometry(0.1, 8, 6), C.brass, fx, G+9.35, fz);
    B(0.03, 1.0, 1.6, T, fx, G+8.0, fz+0.85);
    B(0.03, 1.0, 0.06, C.white, fx, G+8.0, fz+0.08);
    Cy(0.01, 0.01, 8.6, C.white, fx, G+0.6, fz+0.07, 3);
  }
  // monument sign at the gate (team-colour panel on a brick base)
  B(0.7, 0.55, 2.8, C.brick, 23.3, G, -12.2);
  B(0.3, 1.2, 2.5, T, 23.3, G+0.55, -12.2);
  B(0.32, 0.3, 2.0, C.white, 23.3, G+0.9, -12.2);
  B(0.4, 0.1, 2.7, C.concrete, 23.3, G+1.75, -12.2);
  for(const z of [-13.2,-11.2]){ const sh = add(new THREE.IcosahedronGeometry(0.35,0), paint(0x3f5e2c), 22.75, G+0.3, z); }

  // ================= MAINTENANCE / WAREHOUSE BUILDING (metal) =================
  {
    const x0 = 16, x1 = 23, z0 = -19, z1 = -13.6, xm = (x0+x1)/2, zm = (z0+z1)/2, wb = G+0.15, wt = wb+5.0;
    const wallM = paint(0xb8bdb9);
    B(x1-x0+0.4, 0.15, z1-z0+0.4, C.concrete, xm, G, zm);
    B(x1-x0, 5.0, z1-z0, wallM, xm, wb, zm);
    frustum([[x0-0.3,z0-0.3],[x1+0.3,z0-0.3],[x1+0.3,z1+0.3],[x0-0.3,z1+0.3]], [[x0-0.3,zm-0.05],[x1+0.3,zm-0.05],[x1+0.3,zm+0.05],[x0-0.3,zm+0.05]], wt, wt+0.9, C.roof);
    for(let x=x0+0.5; x<x1; x+=0.75){ if(x>17.0 && x<19.2) continue; if(x>19.8 && x<22.1) continue; B(0.06, 5.0, 0.06, paint(0xa6aba7), x, wb, z1+0.03); }
    for(let x=x0+0.5; x<x1; x+=0.75) B(0.06, 5.0, 0.06, paint(0xa6aba7), x, wb, z0-0.03);
    for(let z=z0+0.5; z<z1; z+=0.75) for(const s of [-1,1]) B(0.06, 5.0, 0.06, paint(0xa6aba7), xm+s*(x1-x0)/2+s*0.03, wb, z);
    for(const xc of [18.1, 20.95]){
      B(2.4, 3.6, 0.1, C.trim, xc, wb, z1+0.06);
      for(let y=0.4; y<3.5; y+=0.4) B(2.3, 0.04, 0.04, C.steel, xc, wb+y, z1+0.12);
      B(2.6, 0.45, 0.4, C.trim, xc, wb+3.6, z1+0.2);
      for(const dx of [-1.4, 1.4]){ Cy(0.12,0.12,1.0,C.yellow,xc+dx,G,z1+0.5,8); }
    }
    B(1.0, 2.2, 0.08, C.trim, 22.4, wb, z1+0.04);
    for(let k=0;k<3;k++) B(1.6, 0.4, 0.06, T, 17.0+k*2.5, wt-0.9, z1+0.06);
    B(7.6, 0.3, 0.3, C.trim, xm, wt-0.15, z1+0.3);
    B(7.6, 0.3, 0.3, C.trim, xm, wt-0.15, z0-0.3);
    for(const x of [x0+0.2, x1-0.2]){ B(0.14, 5.0, 0.14, C.trim, x, wb, z1+0.2); }
    for(const x of [17.5, 21.5]){ B(0.2,0.25,0.3,C.trim,x,wb+4.0,z1+0.15); B(0.24,0.06,0.12,C.lamp,x,wb+3.95,z1+0.28); }
    for(const x of [17.6, 21.4]){ B(0.1, 0.9, 1.4, C.glass, x1+0.04, wb+2.5, -16.3+(x-19.5)); }
    // roof exhaust fans
    for(const x of [17.5, 21.5]){ Cy(0.35, 0.35, 0.5, C.galv, x, wt+0.35, zm, 10); Cy(0.5, 0.4, 0.15, C.galv, x, wt+0.85, zm, 10); }
  }
  // dumpster and recycling bin by the shop
  B(1.9, 1.2, 1.2, paint(0x2f5a3a), 16.9, G+0.1, -12.5, R, 0.05);
  B(2.0, 0.08, 1.3, paint(0x264a30), 16.9, G+1.3, -12.5);
  for(const dx of [-0.8, 0.8]) for(const dz of [-0.45,0.45]) Cy(0.08,0.08,0.12,C.dark,16.9+dx,G,-12.5+dz,6);
  B(0.9, 1.1, 0.9, paint(0x2b4f8a), 15.5, G, -12.5, R, 0.05);

  // ================= VEHICLES ON THE LOT =================
  function vehicle(x, z, ry, col, kind){
    const g = group(x, A1, z); g.rotation.y = ry;
    const body = paint(col);
    const L = kind==='pickup' ? 5.8 : kind==='suv' ? 5.0 : 4.8, wb = kind==='pickup' ? 3.6 : 2.85, W = 1.95;
    for(const sx of [-1,1]) for(const sz of [-1,1]){
      const wx = sx*wb/2 + (kind==='pickup' ? 0.4 : 0);
      const w = add(cyl(0.4,0.4,0.28,12), C.rubber, wx, 0.4, sz*0.82, g); w.rotation.x = Math.PI/2;
      const h = add(cyl(0.2,0.2,0.3,8), C.galv, wx, 0.4, sz*0.83, g); h.rotation.x = Math.PI/2;
    }
    B(L, 0.62, W, body, 0, 0.42, 0, g, 0.12);
    B(L+0.06, 0.18, W-0.2, C.dark, 0, 0.32, 0, g);                                // bumpers
    if(kind==='pickup'){
      B(2.1, 0.88, 1.88, body, 0.35, 1.02, 0, g, 0.1);
      const ws = add(new THREE.BoxGeometry(0.05, 0.62, 1.7), C.glass, 1.45, 1.43, 0, g); ws.rotation.z = -0.45;
      B(0.05, 0.55, 1.7, C.glass, -0.73, 1.3, 0, g);
      for(const s of [-1,1]) B(1.6, 0.5, 0.05, C.glass, 0.25, 1.3, s*0.95, g);
      for(const s of [-1,1]) B(2.3, 0.45, 0.08, body, -1.75, 1.02, s*0.93, g);
      B(0.08, 0.45, 1.9, body, -2.88, 1.02, 0, g);
      B(2.3, 0.05, 1.8, C.dark, -1.75, 1.03, 0, g);
      B(0.06, 0.32, 1.2, C.dark, 2.9, 0.62, 0, g);                                // grille
      for(const s of [-1,1]){ B(0.35, 0.1, 0.25, body, 1.1, 1.3, s*1.07, g); }       // mirrors
      B(0.5, 0.08, 0.2, C.lamp, 0.35, 1.92, 0, g);                                // roof beacon base
      B(0.25, 0.12, 0.15, paint(0xe0a020), 0.35, 2.0, 0, g);
    } else {
      frustum([[-1.3,-0.92],[1.0,-0.92],[1.0,0.92],[-1.3,0.92]], [[-0.9,-0.8],[0.3,-0.8],[0.3,0.8],[-0.9,0.8]], 1.04, 1.5, body, g);
      if(kind==='suv'){ B(2.4, 0.5, 1.84, body, -0.8, 1.02, 0, g, 0.08); B(2.2, 0.38, 1.88, C.glass, -0.75, 1.1, 0, g); }
      const ws = add(new THREE.BoxGeometry(0.05, 0.5, 1.6), C.glass, 0.68, 1.27, 0, g); ws.rotation.z = -0.9;
      for(const s of [-1,1]) B(1.6, 0.34, 0.05, C.glass, -0.3, 1.24, s*0.93, g);
      B(0.06, 0.2, 1.0, C.dark, L/2, 0.6, 0, g);
    }
    for(const s of [-1,1]){
      B(0.06, 0.12, 0.35, C.lamp, L/2, 0.82, s*0.66, g);
      B(0.06, 0.14, 0.3, C.red, -L/2, 0.84, s*0.7, g);
    }
  }
  vehicle(21.3, -1.9, 0, 0xf1f1ee, 'pickup');
  vehicle(21.6, 3.3, 0, 0x3a4a5e, 'sedan');
  vehicle(21.5, 5.9, 0, 0x7a2a26, 'suv');
  vehicle(16.8, -6.5, Math.PI/2, 0xd8d6cf, 'pickup');

  // ================= LIGHTS, HYDRANTS, BOLLARDS =================
  function lampPost(x, z, dir, h=8){
    Cy(0.28, 0.3, 0.5, C.concrete, x, G, z, 10);
    Cy(0.08, 0.11, h, C.galv, x, G+0.5, z, 8);
    const ex = x + Math.cos(dir)*1.0, ez = z + Math.sin(dir)*1.0;
    bar([x, G+0.5+h-0.1, z],[ex, G+0.5+h, ez], 0.07, C.galv);
    const hd = B(0.75, 0.14, 0.38, C.trim, ex, G+0.4+h, ez); hd.rotation.y = -dir;
    const ln = B(0.6, 0.03, 0.28, C.lamp, ex, G+0.37+h, ez); ln.rotation.y = -dir;
  }
  lampPost(24.05, 6.8, Math.PI, 8);
  lampPost(15.0, -11.0, Math.PI*0.25, 8);
  lampPost(14.95, 15.0, Math.PI, 8);
  lampPost(-20.0, 8.9, Math.PI, 9);
  lampPost(14.9, -2.0, 0, 8);
  function hydrant(x, z){
    Cy(0.16, 0.18, 0.7, C.red, x, G, z, 10);
    Cy(0.2, 0.2, 0.08, C.red, x, G+0.45, z, 10);
    Cy(0.1, 0.17, 0.18, C.red, x, G+0.7, z, 10);
    hcyl(0.07, 0.5, C.red, x, G+0.5, z, 'x', 8);
    hcyl(0.06, 0.45, C.red, x, G+0.5, z, 'z', 8);
    Cy(0.03, 0.03, 0.08, C.yellow, x, G+0.88, z, 6);
  }
  hydrant(14.9, 11.9); hydrant(-3.0, -9.9); hydrant(-19.8, 11.95); hydrant(21.5, -11.0); hydrant(-9.5, -11.0);
  for(const z of [-9.6, -4.4]){ Cy(0.13, 0.13, 1.0, C.yellow, 24.15, G, z, 8); }
  // bench and trash can by the office entrance
  B(1.6, 0.06, 0.45, paint(0x6b5035), 17.4, G+0.48, 6.4);
  for(const dx of [-0.65, 0.65]) B(0.06, 0.48, 0.4, C.dark, 17.4+dx, G, 6.4);
  B(1.6, 0.4, 0.05, paint(0x6b5035), 17.4, G+0.6, 6.17);
  Cy(0.28, 0.25, 0.9, C.dark, 21.9, G+0.15, 6.0, 10);
  // standby diesel generator in a weather enclosure beside the shop
  B(1.6, 0.15, 3.4, C.concrete, 15.2, G, -16.3);
  B(1.3, 1.6, 3.0, paint(0xc6c3b8), 15.2, G+0.15, -16.3, R, 0.05);
  for(let k=0;k<6;k++) B(0.06, 1.0, 0.04, C.steel, 15.86, G+0.45, -17.5+k*0.5);
  Cy(0.08, 0.08, 1.0, C.dark, 15.2, G+1.75, -17.3, 6);
}});
