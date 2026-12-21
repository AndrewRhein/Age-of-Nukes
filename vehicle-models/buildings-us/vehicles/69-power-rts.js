registerVehicle({ id:'power-rts', name:'Power plant (standalone)', nation:'United States', role:'Generates electricity', build(K){
  const {THREE, add, box, cyl, frustum, group, paint, M, mats} = K;
  const R = K.root, T = mats.team, G = 0.3;   // G = top of the thin pad
  // ---------- materials ----------
  const C = {
    pad: paint(0xa3a098), concrete: paint(0xaeaba3), conc2: paint(0x9a978f),
    hall: paint(0xbfc2bc), hallRib: paint(0xa9ada8), trim: paint(0x56606a), roof: paint(0x9aa0a1), seam: paint(0x8b9192),
    boil: paint(0xc4baa5), boilRib: paint(0xaba18d), girt: paint(0x8a8274),
    stack: paint(0xb4b2ab), stackRib: paint(0x8f8d87), sred: paint(0xb83a26), swhite: paint(0xe8e6e0),
    steel: paint(0x646b70), yellow: paint(0xd7ad2c), galv: paint(0xa9aca8),
    xfmr: paint(0x8b9297), xfmrDark: paint(0x6d747a), porcelain: M(0x7a4127),
    pipe: paint(0x878c8c), brass: mats.brass, jacket: paint(0xc6c4ba), louvre: paint(0x76848b),
    glass: mats.glass, dark: mats.dark, red: mats.red, lamp: mats.lamp,
  };
  // ---------- helpers ----------
  const B = (w,h,d,mat,x,y,z,p=R,bev=0) => add(box(w,h,d,bev), mat, x, y+h/2, z, p);
  const Cy = (rt,rb,h,mat,x,y,z,seg=12,p=R) => add(cyl(rt,rb,h,seg), mat, x, y+h/2, z, p);
  const UP = new THREE.Vector3(0,1,0);
  function rod(a,b,r,mat,seg=6,p=R){
    const A = new THREE.Vector3(...a), E = new THREE.Vector3(...b), d = E.clone().sub(A), L = d.length();
    const m = add(cyl(r,r,L,seg), mat, (A.x+E.x)/2, (A.y+E.y)/2, (A.z+E.z)/2, p);
    m.quaternion.setFromUnitVectors(UP, d.normalize()); return m;
  }
  function bar(a,b,w,mat,p=R){
    const A = new THREE.Vector3(...a), E = new THREE.Vector3(...b), d = E.clone().sub(A), L = d.length();
    const m = add(new THREE.BoxGeometry(w,L,w), mat, (A.x+E.x)/2, (A.y+E.y)/2, (A.z+E.z)/2, p);
    m.quaternion.setFromUnitVectors(UP, d.normalize()); return m;
  }
  function hcyl(r,len,mat,x,y,z,axis='x',seg=12,p=R){
    const m = add(cyl(r,r,len,seg), mat, x, y, z, p);
    if(axis==='x') m.rotation.z = Math.PI/2; else m.rotation.x = Math.PI/2; return m;
  }
  // railing through plan points [[x,z]...] standing at height y
  function railing(pts, y, mat=C.yellow, h=1.07, post=1.8){
    for(let i=0;i<pts.length-1;i++){
      const [x1,z1]=pts[i], [x2,z2]=pts[i+1], L=Math.hypot(x2-x1,z2-z1), n=Math.max(1,Math.round(L/post));
      for(let k=(i===0?0:1);k<=n;k++){ const t=k/n; B(0.05,h,0.05,mat,x1+(x2-x1)*t,y,z1+(z2-z1)*t); }
      bar([x1,y+h,z1],[x2,y+h,z2],0.05,mat); bar([x1,y+h*0.52,z1],[x2,y+h*0.52,z2],0.04,mat);
    }
  }
  // vertical ladder: rails spread along 'axis', optional cage pushed out by out=[dx,dz]
  function ladder(x,y0,y1,z,axis='x',cage=false,out=[0,0]){
    const o = axis==='x' ? [0.22,0] : [0,0.22];
    for(const s of [-1,1]) B(0.05,y1-y0,0.05,C.steel,x+s*o[0],y0,z+s*o[1]);
    for(let y=y0+0.35;y<y1-0.1;y+=0.45) B(axis==='x'?0.44:0.03,0.03,axis==='x'?0.03:0.44,C.steel,x,y,z);
    if(cage){
      for(let y=y0+2.4;y<y1;y+=1.2){ const m=add(new THREE.TorusGeometry(0.36,0.025,4,10), C.steel, x+out[0]*0.36, y, z+out[1]*0.36); m.rotation.x=Math.PI/2; }
      for(const s of [-1,1]) bar([x+out[0]*0.68+s*o[0]*1.2, y0+2.4, z+out[1]*0.68+s*o[1]*1.2],[x+out[0]*0.68+s*o[0]*1.2, y1, z+out[1]*0.68+s*o[1]*1.2],0.03,C.steel);
      bar([x+out[0]*0.72, y0+2.4, z+out[1]*0.72],[x+out[0]*0.72, y1, z+out[1]*0.72],0.03,C.steel);
    }
  }
  function insul(x,y,z,h,r,mat=C.porcelain,sheds=5){
    Cy(r*0.55,r*0.6,h,mat,x,y,z,8);
    for(let k=0;k<sheds;k++) Cy(r,r,0.06,mat,x,y+h*(0.15+0.72*k/Math.max(1,sheds-1)),z,8);
    Cy(r*0.5,r*0.5,0.14,C.galv,x,y+h,z,8);
  }
  // window on a wall facing +-z (s = +1 / -1) at plane z=zf, centre x, bottom y
  function winZ(x,y,zf,s,w,h,mull=1){
    B(w, h, 0.1, C.glass, x, y, zf+s*0.04);
    B(w+0.24, 0.12, 0.16, C.trim, x, y+h, zf+s*0.06);
    B(w+0.36, 0.1, 0.3, C.concrete, x, y-0.1, zf+s*0.12);
    for(const e of [-1,1]) B(0.12, h, 0.16, C.trim, x+e*(w/2+0.06), y, zf+s*0.06);
    for(let k=1;k<=mull;k++) B(0.08, h, 0.14, C.trim, x-w/2+k*w/(mull+1), y, zf+s*0.06);
  }
  function winX(z,y,xf,s,w,h,mull=1){
    B(0.1, h, w, C.glass, xf+s*0.04, y, z);
    B(0.16, 0.12, w+0.24, C.trim, xf+s*0.06, y+h, z);
    B(0.3, 0.1, w+0.36, C.concrete, xf+s*0.12, y-0.1, z);
    for(const e of [-1,1]) B(0.16, h, 0.12, C.trim, xf+s*0.06, y, z+e*(w/2+0.06));
    for(let k=1;k<=mull;k++) B(0.14, h, 0.08, C.trim, xf+s*0.06, y, z-w/2+k*w/(mull+1));
  }
  // wall-pack light on a z-facing wall / x-facing wall
  const lampZ = (x,y,zf,s) => { B(0.4,0.32,0.3,C.trim,x,y,zf+s*0.15); B(0.32,0.08,0.22,C.lamp,x,y-0.06,zf+s*0.17); };
  const lampX = (z,y,xf,s) => { B(0.3,0.32,0.4,C.trim,xf+s*0.15,y,z); B(0.22,0.08,0.32,C.lamp,xf+s*0.17,y-0.06,z); };
  // louvre panel on z-facing wall
  function louvreZ(x,y,zf,s,w,h){
    B(w+0.2, h+0.2, 0.14, C.trim, x, y-0.1, zf+s*0.07);
    for(let yy=0.12; yy<h-0.05; yy+=0.24){ const m = B(w, 0.06, 0.2, C.louvre, x, y+yy, zf+s*0.16); m.rotation.x = s*0.5; }
  }
  function louvreX(z,y,xf,s,w,h){
    B(0.14, h+0.2, w+0.2, C.trim, xf+s*0.07, y-0.1, z);
    for(let yy=0.12; yy<h-0.05; yy+=0.24){ const m = B(0.2, 0.06, w, C.louvre, xf+s*0.16, y+yy, z); m.rotation.z = -s*0.5; }
  }

  // ================= THIN PAD =================
  B(49.8, G, 39.8, C.pad, 0, 0, 0);
  for(const s of [-1,1]){ B(49.8, 0.06, 0.25, C.conc2, 0, G, s*19.77); B(0.25, 0.06, 39.3, C.conc2, s*24.77, G, 0); }

  // layout
  const Z0 = -17.5, Z1 = 11, ZM = (Z0+Z1)/2, HW = (Z1-Z0)/2;   // building depth across z
  const TX0 = 2, TX1 = 23;                                      // turbine hall x range
  const BX0 = -20, BX1 = 2;                                     // boiler house x range
  const HB = G + 0.15;

  // ================= TURBINE HALL =================
  const HT = HB + 22, RISE = 3.6;
  const roofY = z => HT + RISE*(1 - Math.abs(z-ZM)/(HW+0.35));
  B(TX1-TX0+0.6, 0.15, Z1-Z0+0.6, C.concrete, (TX0+TX1)/2, G, ZM);
  B(TX1-TX0, 22, Z1-Z0, C.hall, (TX0+TX1)/2, HB, ZM);
  B(TX1-TX0+0.16, 1.4, Z1-Z0+0.16, C.concrete, (TX0+TX1)/2, HB, ZM);     // concrete base course
  // vertical ribs on the long walls and the front gable wall
  for(let x=TX0+0.75; x<TX1-0.2; x+=0.75) for(const [zf,s] of [[Z0,-1],[Z1,1]]) B(0.08, 20.0, 0.08, C.hallRib, x, HB+1.4, zf+s*0.04);
  for(let z=Z0+0.75; z<Z1-0.2; z+=0.75){ if(Math.abs(z-ZM) < 5.3) continue; B(0.08, 20.0, 0.08, C.hallRib, TX1+0.04, HB+1.4, z); }
  // eave trim, gutters and downpipes
  for(const [zf,s] of [[Z0,-1],[Z1,1]]){
    B(TX1-TX0+0.3, 0.5, 0.3, C.trim, (TX0+TX1)/2, HT-0.5, zf+s*0.15);
    B(TX1-TX0+0.6, 0.3, 0.3, C.trim, (TX0+TX1)/2, HT-0.3, zf+s*0.45);
    for(const x of [TX0+1.0, (TX0+TX1)/2, TX1-0.6]){ B(0.2, HT-HB-0.4, 0.2, C.trim, x, HB+0.1, zf+s*0.4); B(0.2,0.2,0.4,C.trim,x,HT-0.4,zf+s*0.25); }
  }
  // gable roof with standing seams, ridge cap and ridge ventilators
  frustum([[TX0,Z0-0.35],[TX1+0.35,Z0-0.35],[TX1+0.35,Z1+0.35],[TX0,Z1+0.35]],
          [[TX0,ZM-0.12],[TX1+0.35,ZM-0.12],[TX1+0.35,ZM+0.12],[TX0,ZM+0.12]], HT, HT+RISE, C.roof);
  for(let x=TX0+0.6; x<TX1+0.2; x+=1.0) for(const s of [-1,1]) bar([x, HT+0.03, ZM+s*(HW+0.3)],[x, HT+RISE-0.02, ZM+s*0.12],0.07,C.seam);
  B(TX1-TX0+0.35, 0.18, 0.7, C.trim, (TX0+TX1)/2+0.17, HT+RISE-0.1, ZM);
  for(const x of [5, 9, 13, 17, 21]){
    B(2.2, 0.9, 1.6, C.galv, x, HT+RISE-0.05, ZM);
    for(let k=0;k<4;k++) B(0.06, 0.6, 1.7, C.steel, x-0.8+k*0.53, HT+RISE+0.1, ZM);
    B(2.6, 0.14, 2.0, C.trim, x, HT+RISE+0.85, ZM);
  }
  // gooseneck roof vents on both slopes
  for(const x of [4.2, 8.2, 12.2, 16.2, 20.2]) for(const s of [-1,1]){ const z = ZM+s*8; Cy(0.18,0.18,0.9,C.galv,x,roofY(z)-0.2,z,8); Cy(0.3,0.22,0.3,C.galv,x,roofY(z)+0.7,z,8); }
  // fascia along the front gable edge
  for(const s of [-1,1]) bar([TX1+0.42, HT, ZM+s*(HW+0.35)],[TX1+0.42, HT+RISE, ZM], 0.18, C.trim);
  // high strip windows on both long walls (two rows), wall lights, louvres low down
  for(const [zf,s] of [[Z0,-1],[Z1,1]]){
    for(let x=TX0+2.6; x<TX1-1.5; x+=3.6){
      winZ(x, HB+12.6, zf, s, 2.8, 2.0, 2);
      winZ(x, HB+16.4, zf, s, 2.8, 2.0, 2);
    }
    for(const x of [TX0+4.4, TX0+11.6, TX0+18.8]) lampZ(x, HB+9.0, zf, s);
    if(s<0){
      for(const x of [TX0+6.2, TX0+13.4]) louvreZ(x, HB+3.0, zf, s, 2.4, 2.4);
      for(const x of [TX0+2.6, TX0+9.8, TX0+16.6]) winZ(x, HB+6.2, zf, s, 2.8, 1.8, 2);
      for(const x of [TX0+3.2, TX0+16.8]){ B(1.1, 2.3, 0.12, C.trim, x, HB, zf+s*0.06); B(1.6, 0.1, 0.9, C.trim, x, HB+2.6, zf+s*0.45); lampZ(x, HB+3.1, zf, s); }
    }
  }
  // team bands: segmented fascia band high on both long walls
  for(const [zf,s] of [[Z0,-1],[Z1,1]]) for(let x=TX0+1.8; x<TX1-1; x+=3.6) B(3.0, 1.2, 0.08, T, x, HT-2.4, zf+s*0.1);
  // ---- front gable wall (x = TX1): big roll-up door, man doors, windows, team emblem ----
  {
    const fx = TX1;
    B(0.3, 12.6, 10.2, C.trim, fx+0.1, HB, ZM);                 // door surround
    B(0.14, 12.0, 9.4, C.hallRib, fx+0.2, HB, ZM);               // roll-up curtain
    for(let y=0.5; y<12; y+=0.5) B(0.08, 0.06, 9.4, C.trim, fx+0.3, HB+y, ZM);
    B(0.8, 0.9, 10.4, C.trim, fx+0.4, HB+12.6, ZM);              // coil hood
    for(const e of [-1,1]){
      Cy(0.18,0.18,1.2,C.yellow,fx+0.55,G,ZM+e*4.9,8); Cy(0.2,0.2,0.1,C.yellow,fx+0.55,G+1.2,ZM+e*4.9,8);   // door bollards
      for(let y=1.6; y<12; y+=2.6) B(0.12,1.3,0.06,C.yellow,fx+0.27,HB+y,ZM+e*5.08);   // hazard stripes on jambs
      // personnel door with canopy and light
      const z = ZM+e*9.2;
      B(0.12, 2.3, 1.1, C.trim, fx+0.06, HB, z);
      B(0.05, 0.6, 0.4, C.glass, fx+0.13, HB+1.35, z+0.2);
      B(0.06, 0.06, 0.2, C.galv, fx+0.15, HB+1.05, z-0.35);
      B(1.0, 0.1, 1.6, C.trim, fx+0.5, HB+2.6, z);
      for(const zz of [z-0.7,z+0.7]) bar([fx+0.02,HB+2.05,zz],[fx+0.95,HB+2.6,zz],0.05,C.trim);
      lampX(z, HB+3.2, fx, 1);
      // louvres and windows across the gable wall
      louvreX(ZM+e*9.2, HB+6.0, fx, 1, 2.4, 2.4);
      winX(ZM+e*7.6, HB+14.2, fx, 1, 2.8, 2.2, 2);
      winX(ZM+e*11.4, HB+14.2, fx, 1, 2.4, 2.2, 1);
    }
    for(const z of [ZM-2.4, ZM+2.4]) winX(z, HB+14.2, fx, 1, 3.6, 2.2, 2);
    B(0.1, 1.2, 26, T, fx+0.12, HT-2.4, ZM);                     // team band across the gable
    // gable triangle: team emblem panel and louvre
    B(0.14, 2.2, 4.4, C.trim, fx+0.42, HT+0.1, ZM);
    B(0.1, 1.8, 4.0, T, fx+0.52, HT+0.3, ZM);
    B(0.06, 0.5, 3.0, C.swhite, fx+0.58, HT+0.95, ZM);
    for(const y of [HB+11.5, HB+18.8]) for(const z of [Z0+0.8, Z1-0.8]) lampX(z, y, fx, 1);
  }
  // fire escape ladder up the -z wall to the roof
  ladder(TX1-1.5, HB+1.4, HT+0.3, Z0-0.45, 'x', true, [0,-1]);
  for(let y=HB+3; y<HT; y+=4) for(const e of [-1,1]) B(0.08,0.08,0.45,C.steel,TX1-1.5+e*0.22,y,Z0-0.22);

  // ================= BOILER HOUSE (tall block behind the hall) =================
  const BT = HB + 36;
  B(BX1-BX0+0.6, 0.15, Z1-Z0+0.6, C.concrete, (BX0+BX1)/2, G, ZM);
  B(BX1-BX0, 36, Z1-Z0, C.boil, (BX0+BX1)/2, HB, ZM);
  B(BX1-BX0+0.16, 1.4, Z1-Z0+0.16, C.concrete, (BX0+BX1)/2, HB, ZM);
  // parapet walls with coping, membrane roof deck with seams, roof hatches, lightning air terminals
  for(const [zf,s] of [[Z0,-1],[Z1,1]]){ B(BX1-BX0+0.3, 1.3, 0.4, C.boilRib, (BX0+BX1)/2, BT, zf+s*0.05); B(BX1-BX0+0.5, 0.2, 0.6, C.trim, (BX0+BX1)/2, BT+1.3, zf+s*0.05); }
  for(const xf of [BX0, BX1]){ B(0.4, 1.3, Z1-Z0-0.4, C.boilRib, xf+(xf<0?-0.05:0.05), BT, ZM); B(0.6, 0.2, Z1-Z0-0.4, C.trim, xf+(xf<0?-0.05:0.05), BT+1.3, ZM); }
  B(BX1-BX0-0.4, 0.06, Z1-Z0-0.4, paint(0x6f777c), (BX0+BX1)/2, BT, ZM);
  for(let x=BX0+1.5; x<BX1-0.5; x+=1.5) B(0.08, 0.04, Z1-Z0-0.5, C.seam, x, BT+0.06, ZM);
  for(let x=BX0+0.6; x<BX1; x+=2.4) for(const zf of [Z0+0.05, Z1-0.05]){ Cy(0.03,0.03,0.9,C.galv,x,BT+1.5,zf,4); Cy(0.07,0.07,0.08,C.galv,x,BT+1.5,zf,6); }
  for(let z=Z0+2.4; z<Z1-1; z+=2.4) for(const xf of [BX0-0.05, BX1+0.05]){ Cy(0.03,0.03,0.9,C.galv,xf,BT+1.5,z,4); Cy(0.07,0.07,0.08,C.galv,xf,BT+1.5,z,6); }
  for(const [x,z] of [[-12,-15],[-6,8]]){ B(1.4,0.5,1.4,C.trim,x,BT+0.06,z); B(1.5,0.08,1.5,C.steel,x,BT+0.56,z); }
  // rooftop HVAC units on curbs with ducts
  for(const [x,z] of [[-5,-2.5],[-14,-2.5]]){
    B(3.4,0.3,2.2,C.conc2,x,BT+0.06,z); B(3.2,1.5,2.0,paint(0xc9c8c0),x,BT+0.36,z);
    for(let k=0;k<5;k++) B(0.05,1.1,2.02,C.louvre,x-1.3+k*0.4,BT+0.55,z);
    for(const dz of [-0.5,0.5]){ Cy(0.42,0.42,0.12,C.dark,x+0.9,BT+1.86,z+dz,12); Cy(0.46,0.46,0.06,C.steel,x+0.9,BT+1.98,z+dz,12); }
    B(1.0,0.6,1.0,C.galv,x-2.1,BT+0.06,z);
  }
  // ribs (vertical) and girts (horizontal) on all faces that show
  for(let x=BX0+1; x<BX1-0.3; x+=1.0) for(const [zf,s] of [[Z0,-1],[Z1,1]]) B(0.1, 34.6, 0.1, C.boilRib, x, HB+1.4, zf+s*0.05);
  for(let z=Z0+1; z<Z1-0.3; z+=1.0){
    B(0.1, 34.6, 0.1, C.boilRib, BX0-0.05, HB+1.4, z);
    B(0.1, BT-(HT+RISE)+0.2, 0.1, C.boilRib, BX1+0.05, roofY(z)-0.2, z);   // front face above the hall roof
  }
  for(const y of [8, 14, 20, 26, 32]){
    for(const [zf,s] of [[Z0,-1],[Z1,1]]) B(BX1-BX0, 0.3, 0.16, C.girt, (BX0+BX1)/2, HB+y, zf+s*0.1);
    B(0.16, 0.3, Z1-Z0, C.girt, BX0-0.1, HB+y, ZM);
  }
  B(0.16, 0.3, Z1-Z0, C.girt, BX1+0.1, HB+32, ZM);
  // windows: rows on both long walls and the rear
  for(const [zf,s] of [[Z0,-1],[Z1,1]]) for(const y of [HB+9.4, HB+15.4, HB+21.4, HB+27.4]){
    for(let x=BX0+2.5; x<BX1-1; x+=3.0){ if(s<0 && x>-5) continue; winZ(x, y, zf, s, 1.8, 1.6, 1); }
  }
  for(const y of [HB+9.4, HB+15.4, HB+21.4, HB+27.4, HB+31.4]) for(let z=Z0+3; z<Z1-1; z+=3.5) if(Math.abs(z-(-11))>3.2 && Math.abs(z-5)>3.2) winX(z, y, BX0, -1, 1.8, 1.6, 1);
  for(let z=Z0+2.4; z<Z1-1; z+=3.4) winX(z, HB+27.4, BX1, 1, 2.0, 1.6, 1);
  // big louvres low on the rear face, doors
  for(const z of [-15, -3, 9]) louvreX(z, HB+2.6, BX0, -1, 2.6, 3.0);
  for(const z of [-7, 1]){ B(0.12, 4.2, 3.6, C.trim, BX0-0.06, HB, z); for(let y=0.4;y<4.2;y+=0.4) B(0.06,0.05,3.4,C.boilRib,BX0-0.14,HB+y,z); lampX(z, HB+5.0, BX0, -1); }
  // team bands: high on all four faces of the boiler house
  for(const [zf,s] of [[Z0,-1],[Z1,1]]) for(let x=BX0+2; x<BX1-0.5; x+=3.6) B(3.0, 1.4, 0.08, T, x, BT-3.2, zf+s*0.14);
  for(let z=Z0+2; z<Z1-0.5; z+=3.6){ B(0.08, 1.4, 3.0, T, BX0-0.14, BT-3.2, z); B(0.08, 1.4, 3.0, T, BX1+0.14, BT-3.2, z); }
  // gutters/downpipes on the rear corners
  for(const z of [Z0+0.4, Z1-0.4]) B(0.24, 36, 0.24, C.trim, BX0-0.25, HB, z);

  // ---- external catwalks with railings and ladders on the -z face ----
  for(const y of [HB+12, HB+24]){
    B(14.2, 0.12, 1.5, C.steel, -12.4, y, Z0-0.75);
    B(14.2, 0.3, 0.12, C.steel, -12.4, y-0.3, Z0-1.45);
    railing([[-19.45, Z0-0.05],[-19.45, Z0-1.45],[-5.35, Z0-1.45],[-5.35, Z0-0.05]], y+0.12);
    for(const x of [-18.5, -14.8, -11.1, -7.4]) bar([x, y-0.3, Z0-1.4],[x, y-1.8, Z0-0.02], 0.12, C.steel);   // knee braces
  }
  ladder(-17.2, HB+1.4, HB+12.1, Z0-1.2, 'x');
  ladder(-7.0, HB+12.1, HB+24.1, Z0-1.2, 'x');
  ladder(-17.2, HB+24.1, BT+1.3, Z0-0.4, 'x');
  // vertical steam / feedwater pipes up the -z face with brackets
  for(const [x,r,m] of [[-9.2,0.32,C.jacket],[-10.4,0.22,C.pipe],[-13.0,0.4,C.jacket],[-15.6,0.22,C.pipe]]){
    Cy(r,r,BT-HB-1.0,m,x,HB+1.4,Z0-(r+0.15),10);
    B(0.5,0.25,0.5,C.steel,x,HB+1.15,Z0-(r+0.15));
    for(let y=HB+4; y<BT; y+=5) B(0.14,0.14,r+0.2,C.steel,x,y,Z0-(r+0.15)/2-0.02);
  }

  // ---- enclosed stair tower on the -z face (roof access) ----
  {
    const sx0 = -4.8, sx1 = 0.8, sz0 = Z0-1.9, sz1 = Z0, top = BT+3.2;
    B(sx1-sx0, top-HB, sz1-sz0+0.05, C.hall, (sx0+sx1)/2, HB, (sz0+sz1)/2);
    B(sx1-sx0+0.3, 0.25, sz1-sz0+0.35, C.trim, (sx0+sx1)/2, top, (sz0+sz1)/2);
    B(sx1-sx0+0.12, 1.4, sz1-sz0+0.1, C.concrete, (sx0+sx1)/2, HB, (sz0+sz1)/2);
    for(let y=HB+3.2; y<top-1.5; y+=3.6){
      B(1.2, 2.2, 0.08, C.glass, (sx0+sx1)/2, y, sz0-0.04);
      B(1.4, 0.12, 0.16, C.trim, (sx0+sx1)/2, y+2.2, sz0-0.06);
      B(1.5, 0.1, 0.3, C.concrete, (sx0+sx1)/2, y-0.1, sz0-0.12);
      B(0.08, 1.6, 1.0, C.glass, sx1+0.04, y+0.3, (sz0+sz1)/2);
      B(0.16, 0.12, 1.2, C.trim, sx1+0.06, y+1.9, (sz0+sz1)/2);
    }
    for(const x of [sx0+0.1, sx1-0.1]) B(0.12, top-HB-1.4, 0.12, C.trim, x, HB+1.4, sz0-0.04);
    B(1.1, 2.3, 0.12, C.trim, (sx0+sx1)/2, HB, sz0-0.06);              // ground door
    B(1.6, 0.12, 0.4, C.trim, (sx0+sx1)/2, HB+2.6, sz0-0.2);            // canopy
    lampZ((sx0+sx1)/2, HB+3.1, sz0, -1);
    B(4.6, 1.0, 0.08, T, (sx0+sx1)/2, top-1.6, sz0-0.04);               // team band on the tower
    B(0.08, 1.0, 1.8, T, sx1+0.04, top-1.6, (sz0+sz1)/2);
    B(0.08, 1.0, 1.8, T, sx0-0.04, top-1.6, (sz0+sz1)/2);
    B(1.0, 1.6, 0.12, C.trim, (sx0+sx1)/2, BT+1.5, sz1+0.06);           // roof door
    B(1.3, 0.1, 0.6, C.trim, (sx0+sx1)/2, BT+3.2-0.1, sz1+0.3);
    Cy(0.05,0.05,3.0,C.galv,sx0+0.5,top+0.25,sz0+0.6,6);                // antenna mast
    B(0.3,0.3,0.3,C.galv,sx0+0.5,top+0.25,sz0+0.6);
    B(0.4,0.2,0.4,C.red,sx0+0.5,top+3.2,sz0+0.6);
  }

  // ---- boiler roof equipment: steam drums, safety-valve silencers, vents, railing, exhaust fans ----
  const RY = BT+0.06;   // roof deck
  railing([[BX0+0.1, Z0+0.05],[BX1-0.1, Z0+0.05],[BX1-0.1, Z1-0.05],[BX0+0.1, Z1-0.05],[BX0+0.1, Z0+0.05]], BT+1.5, C.yellow, 1.07, 2.0);
  for(const [zc, r, len] of [[-9.5, 1.15, 14], [3.0, 0.95, 12]]){
    for(const dx of [-4.5, 0, 4.5]) B(0.9, 0.7, 1.6, C.steel, -9+dx, RY, zc);
    hcyl(r, len, C.galv, -9, RY+0.6+r, zc, 'x', 18);
    for(const e of [-1,1]){ const h = add(new THREE.SphereGeometry(r,16,8), C.galv, -9+e*len/2, RY+0.6+r, zc); h.scale.x = 0.45; }
    for(const dx of [-5, -2.5, 2.5, 5]) Cy(r+0.06, r+0.06, 0.18, C.steel, -9+dx, RY+0.6+r-0.09, zc, 18).rotation.z = Math.PI/2;
    // safety valve vent pipes + silencers on top of the drum
    for(const dx of [-3.6, 0, 3.6]){
      Cy(0.12,0.12,2.2,C.pipe,-9+dx,RY+0.5+2*r,zc,8);
      Cy(0.42,0.42,1.6,C.galv,-9+dx,RY+2.6+2*r,zc,12);
      Cy(0.25,0.42,0.2,C.galv,-9+dx,RY+4.2+2*r,zc,12);
      Cy(0.14,0.14,0.6,C.galv,-9+dx,RY+4.4+2*r,zc,8);
    }
    // gauge column on the drum end
    Cy(0.08,0.08,1.4,C.pipe,-9+len/2-0.3,RY+0.1,zc+r*0.6,6);
  }
  for(const [x,z] of [[-17,-14],[-17,8],[-2,-14],[-2,8]]){
    B(2.2, 1.2, 2.2, C.galv, x, RY, z);
    const f = add(cyl(0.8,0.8,0.12,14), C.dark, x, RY+1.26, z);
    for(let k=0;k<3;k++){ const bl = B(1.5,0.04,0.12,C.steel,x,RY+1.3,z); bl.rotation.y = k*Math.PI/3; }
  }
  for(const z of [-4, 0]) for(const x of [-16, -3]){ Cy(0.2,0.2,1.2,C.galv,x,RY,z,8); Cy(0.36,0.2,0.3,C.galv,x,RY+1.2,z,8); }

  // ================= TWIN STACKS with red/white aviation bands =================
  const SX = -21.58, SH = 58, sTop = G + 1.0 + SH;
  const sR = y => 2.35 - 0.5*(y - (G+1.0))/SH;
  for(const zc of [-11, 5]){
    Cy(2.7, 2.75, 1.0, C.concrete, SX, G, zc, 24);
    for(let k=0;k<8;k++){ const a=k/8*Math.PI*2; B(0.35,0.4,0.35,C.steel,SX+Math.cos(a)*2.45,G+1.0,zc+Math.sin(a)*2.45); }
    // shaft made of stacked segments: grey lower, team band, red/white top
    const segs = [];
    let y = G+1.0;
    const step = (h, mat) => { segs.push([y, y+h, mat]); y += h; };
    for(let k=0;k<5;k++) step(6.0, C.stack);
    step(2.4, T); step(1.2, C.stack); step(1.0, T);
    step(3.4, C.stack);
    for(let k=0;k<6;k++) step((sTop - 0.6 - y)/(6-k), k%2 ? C.swhite : C.sred);
    for(const [y0,y1,mat] of segs) Cy(sR(y1), sR(y0), y1-y0, mat, SX, y0, zc, 24);
    for(let yy=G+7; yy<G+31; yy+=6) Cy(sR(yy)+0.08, sR(yy)+0.08, 0.22, C.stackRib, SX, yy-0.11, zc, 24);
    Cy(sR(sTop)+0.08, sR(sTop)+0.08, 0.6, C.sred, SX, sTop-0.6, zc, 24);     // top cap ring
    Cy(sR(sTop)-0.15, sR(sTop)-0.15, 0.05, C.dark, SX, sTop-0.02, zc, 24);    // open flue
    for(let k=0;k<6;k++){ const a=k/6*Math.PI*2; const m = B(0.1,0.7,0.5,C.trim,SX+Math.cos(a)*(sR(sTop)+0.05),sTop-0.8,zc+Math.sin(a)*(sR(sTop)+0.05)); m.rotation.y = -a; }
    // two service platforms
    for(const py of [G+32, G+50]){
      const pr = sR(py);
      const ring = add(new THREE.RingGeometry(pr-0.05, pr+1.3, 24, 1), C.steel, SX, py, zc); ring.rotation.x = -Math.PI/2;
      const ring2 = add(new THREE.RingGeometry(pr-0.05, pr+1.3, 24, 1), C.steel, SX, py-0.02, zc); ring2.rotation.x = Math.PI/2;
      const edge = add(new THREE.CylinderGeometry(pr+1.3, pr+1.3, 0.2, 24, 1, true), C.steel, SX, py-0.1, zc);
      for(const [hh, rr] of [[1.07,0.045],[0.55,0.035]]){ const tr = add(new THREE.TorusGeometry(pr+1.25, rr, 4, 28), C.yellow, SX, py+hh, zc); tr.rotation.x = Math.PI/2; }
      for(let k=0;k<14;k++){ const a=k/14*Math.PI*2; B(0.05,1.07,0.05,C.yellow,SX+Math.cos(a)*(pr+1.25),py,zc+Math.sin(a)*(pr+1.25)); }
      for(let k=0;k<8;k++){ const a=(k+0.5)/8*Math.PI*2; bar([SX+Math.cos(a)*(pr+1.2),py-0.05,zc+Math.sin(a)*(pr+1.2)],[SX+Math.cos(a)*sR(py-1.6),py-1.6,zc+Math.sin(a)*sR(py-1.6)],0.12,C.steel); }
      // aviation lights on the platform rail
      for(const a of [0.5, 2.6, 4.7]){ const x=SX+Math.cos(a)*(pr+1.25), z=zc+Math.sin(a)*(pr+1.25); B(0.12,0.25,0.12,C.steel,x,py+1.07,z); B(0.24,0.24,0.24,C.red,x,py+1.3,z); }
      // CEMS sampling boxes
      for(const a of [1.6, 3.6]) B(0.5,0.6,0.5,C.galv,SX+Math.cos(a)*(pr+0.25),py,zc+Math.sin(a)*(pr+0.25));
    }
    // aircraft warning lights on the rim
    for(const a of [0.3, 2.4, 4.5]){ const x=SX+Math.cos(a)*(sR(sTop)+0.1), z=zc+Math.sin(a)*(sR(sTop)+0.1); B(0.14,0.35,0.14,C.steel,x,sTop,z); B(0.26,0.26,0.26,C.red,x,sTop+0.3,z); }
    // caged ladder up the -x face with standoff brackets
    // ladder follows the taper: rails stand 0.3 m off the shaft all the way up
    const lxAt = yy => SX - sR(yy) - 0.3, y0L = G+1.0, y1L = sTop-0.2;
    for(const e of [-1,1]) bar([lxAt(y0L), y0L, zc+e*0.22],[lxAt(y1L), y1L, zc+e*0.22], 0.05, C.steel);
    for(let yy=y0L+0.35; yy<y1L-0.1; yy+=0.45) B(0.03,0.03,0.44,C.steel,lxAt(yy),yy,zc);
    for(let yy=y0L+2.4; yy<y1L; yy+=1.2){ const m=add(new THREE.TorusGeometry(0.36,0.025,4,10), C.steel, lxAt(yy)-0.36, yy, zc); m.rotation.x=Math.PI/2; }
    for(const e of [-1,0,1]) bar([lxAt(y0L+2.4)-0.7+Math.abs(e)*0.15, y0L+2.4, zc+e*0.27],[lxAt(y1L)-0.7+Math.abs(e)*0.15, y1L, zc+e*0.27], 0.03, C.steel);
    for(let yy=G+3; yy<sTop-1; yy+=4) for(const e of [-1,1]) bar([lxAt(yy), yy, zc+e*0.22],[SX - sR(yy) + 0.1, yy, zc+e*0.22], 0.07, C.steel);
    // base access door
    B(0.2, 2.2, 1.2, C.trim, SX-sR(G+1)+0.05, G+1.0, zc+ (zc<0 ? -0.9 : 0.9));
    // breeching duct from the boiler house rear wall into the stack
    const dy = HB+22, dh = 7.0;
    B(BX0-SX+0.2, dh, 4.4, C.boil, (BX0+SX)/2-0.1, dy, zc);
    for(const xx of [BX0-0.5, (BX0+SX)/2]) B(0.25, dh+0.3, 4.7, C.boilRib, xx, dy-0.15, zc);
    B(BX0-SX+0.2, 0.25, 4.7, C.boilRib, (BX0+SX)/2-0.1, dy+dh, zc);
    for(const e of [-1,1]) bar([BX0-0.1, dy-3.5, zc+e*1.8],[SX+sR(dy)*0.4, dy+0.05, zc+e*1.8], 0.2, C.steel);   // duct knee braces
  }
  // stack tie beam (lateral brace between the stacks at the upper platform level)
  hcyl(0.25, 16 - 2*sR(G+40) + 0.2, C.steel, SX, G+40, -3, 'z', 8);
  for(const zc of [-11,5]) B(0.9,0.9,0.9,C.steel,SX,G+39.55,zc + (zc<0 ? sR(G+40)+0.2 : -(sR(G+40)+0.2)));

  // ================= TRANSFORMER BAY against the +z wall =================
  const TZ0 = Z1, TZ1 = 19.5, TZC = 15.4;
  B(TX1-BX0+0.5, 0.3, TZ1-TZ0, C.concrete, (BX0+TX1)/2+0.25, G, (TZ0+TZ1)/2);     // raised containment slab
  const fwX = [-19.7, -11.7, -3.7, 4.3, 12.3, 20.3];
  for(const x of fwX){
    B(0.5, 9.0, TZ1-TZ0-0.2, C.concrete, x, G+0.3, (TZ0+TZ1)/2 - 0.1);                 // fire walls
    B(0.62, 0.2, TZ1-TZ0, C.conc2, x, G+9.3, (TZ0+TZ1)/2 - 0.1);
    B(0.08, 0.8, TZ1-TZ0-0.3, T, x+0.27, G+7.6, (TZ0+TZ1)/2 - 0.1);                    // team stripe both sides
    B(0.08, 0.8, TZ1-TZ0-0.3, T, x-0.27, G+7.6, (TZ0+TZ1)/2 - 0.1);
  }
  for(let i=0;i<fwX.length-1;i++){
    const xb = (fwX[i]+fwX[i+1])/2, y0 = G+0.3;
    // oil containment kerb
    for(const e of [-1,1]) B(7.4, 0.35, 0.2, C.conc2, xb, y0, TZC+e*3.3);
    // main tank
    B(4.8, 4.8, 3.6, C.xfmr, xb, y0+0.3, TZC, R, 0.08);
    B(5.0, 0.2, 3.8, C.xfmrDark, xb, y0+5.1, TZC);
    for(const e of [-1,1]) B(4.8, 0.3, 0.3, C.xfmrDark, xb, y0, TZC+e*1.5);              // skids
    for(const dx of [-1.6,0,1.6]) B(0.14, 4.6, 0.12, C.xfmrDark, xb+dx, y0+0.4, TZC+1.84); // tank stiffeners
    // radiator banks on the outer face and both ends
    for(let k=0;k<11;k++) B(0.06, 3.6, 0.9, C.xfmr, xb-2.0+k*0.4, y0+0.7, TZC+2.35);
    for(const yy of [y0+0.8, y0+4.1]) hcyl(0.09, 4.4, C.xfmrDark, xb, yy, TZC+2.35, 'x', 6);
    for(const yy of [y0+0.8, y0+4.1]) hcyl(0.08, 0.5, C.xfmrDark, xb, yy, TZC+1.95, 'z', 6);
    for(const e of [-1,1]){
      for(let k=0;k<6;k++) B(0.7, 3.4, 0.06, C.xfmr, xb+e*2.75, y0+0.8, TZC-1.25+k*0.5);
      hcyl(0.08, 2.8, C.xfmrDark, xb+e*2.75, y0+4.25, TZC, 'z', 6);
      hcyl(0.08, 2.8, C.xfmrDark, xb+e*2.75, y0+0.9, TZC, 'z', 6);
    }
    // cooling fans under the outer radiators
    for(const dx of [-1.2, 1.2]){ const f = hcyl(0.42, 0.25, C.dark, xb+dx, y0+0.5+0.42, TZC+2.95, 'z', 12); B(0.95,0.95,0.06,C.steel,xb+dx,y0+0.45,TZC+2.85); }
    // conservator tank on struts
    for(const dx of [-1.6, 1.6]) B(0.14, 1.0, 0.14, C.xfmrDark, xb+dx, y0+5.3, TZC-1.2);
    hcyl(0.45, 4.0, C.xfmr, xb, y0+6.6, TZC-1.2, 'x', 12);
    rod([xb+1.0, y0+5.3, TZC-0.9],[xb+1.0, y0+6.3, TZC-1.1], 0.06, C.pipe);
    // HV bushings + neutral
    for(const k of [-1,0,1]) insul(xb+k*1.2, y0+5.3, TZC+0.5, 2.6, 0.2, C.porcelain, 7);
    insul(xb+2.0, y0+5.3, TZC+1.2, 1.0, 0.12, C.porcelain, 3);
    // LV isolated-phase bus duct into the hall wall
    B(3.0, 1.2, TZC-1.8-TZ0+0.05, C.xfmrDark, xb, y0+3.0, (TZ0+TZC-1.8)/2);
    for(const dx of [-1.2, 1.2]) B(0.2, 3.0, 0.2, C.steel, xb+dx, y0, TZ0+1.2);
    B(3.3, 1.5, 0.15, C.xfmrDark, xb, y0+2.85, TZ0+0.07);
    // lifting lugs, drain valve, pressure relief and gas relay pipework
    for(const dx of [-2.3, 2.3]) for(const dz of [-1.5, 1.5]) B(0.25, 0.35, 0.12, C.xfmrDark, xb+dx, y0+5.25, TZC+dz);
    B(0.3, 0.3, 0.3, C.xfmrDark, xb+0.9, y0+0.6, TZC+1.95); hcyl(0.12, 0.3, C.brass||C.galv, xb+0.9, y0+0.75, TZC+2.2, 'z', 8);
    Cy(0.18, 0.18, 0.5, C.xfmrDark, xb-1.2, y0+5.3, TZC-0.2, 8); Cy(0.26, 0.26, 0.08, C.xfmrDark, xb-1.2, y0+5.8, TZC-0.2, 8);
    // control cabinet and nameplate
    B(0.8, 1.6, 0.5, C.xfmrDark, xb-1.6, y0+0.3, TZC+1.8+0.25);
    B(1.0, 0.5, 0.05, C.swhite, xb+0.4, y0+2.6, TZC+1.84);
    // wall-mounted take-off insulators and conductors from the HV bushings up to the wall
    for(const k of [-1,0,1]){
      const wx = xb+k*1.6, wy = HB+14.5;
      B(0.2, 0.2, 1.0, C.galv, wx, wy-0.1, TZ0+0.5);
      const g = group(wx, wy, TZ0+1.0); g.rotation.x = Math.PI/2;
      Cy(0.08,0.1,0.9,C.porcelain,0,0,0,8,g); for(let s=0;s<4;s++) Cy(0.18,0.18,0.05,C.porcelain,0,0.15+s*0.2,0,8,g);
      rod([xb+k*1.2, y0+5.3+2.74, TZC+0.5],[wx, wy, TZ0+1.9], 0.05, C.galv, 4);
    }
  }
  // overhead bus gantry beam along the wall above the bay and outgoing line arms on the roof edge
  B(TX1-BX0, 0.5, 0.5, C.galv, (BX0+TX1)/2, HB+15.3, TZ0+0.25);
  for(let x=BX0+0.5; x<TX1; x+=4) B(0.3, 0.3, 0.8, C.galv, x, HB+15.0, TZ0+0.4);
}});
