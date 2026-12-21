// Barracks (standalone RTS copy) — one big five-storey US Army barracks block filling its 30 x 40 m lot.
// +X = front (entrance portico), +Z = right, +Y up. Building only: no yard, vehicles, people or props.
registerVehicle({ id:'camp-rts', name:'Barracks (standalone)', nation:'United States', role:'Trains infantry', build(K){
  const {THREE, add, box, cyl, group, paint, M, mats} = K;
  const R = K.root, team = mats.team, PI = Math.PI;
  // ---------- materials ----------
  const C = {
    brick: paint(0xa35d3f), brickD: paint(0x7f4632), brickL: paint(0xb87454), trim: paint(0xe6dfcc), stone: paint(0xd2c8b2),
    roof: paint(0x55504c), seam: paint(0x6c6661), cap: paint(0x45413e), conc: paint(0xc4bfb4), concD: paint(0xa7a298),
    frame: M(0x3f3a35), metal: M(0x8c8f8f,{roughness:0.6}), galv: M(0xa8acac,{roughness:0.5}), white: M(0xedede8),
    acu: M(0xd5d1c7), grille: M(0x575959), door: paint(0x5b3a2b), gold: M(0xc9a640,{roughness:0.4}),
    glass: mats.glass, dark: mats.dark, lamp: mats.lamp,
  };
  // ---------- helpers ----------
  const B = (w,h,d,mat,x,y0,z,p=R,bev=0.03) => add(box(w,h,d,bev),mat,x,y0+h/2,z,p);
  const Cy = (r,h,mat,x,y0,z,seg=10,p=R,r2) => add(cyl(r,r2===undefined?r:r2,h,seg),mat,x,y0+h/2,z,p);
  const UP = new THREE.Vector3(0,1,0), XX = new THREE.Vector3(1,0,0);
  function beam(a,b,r,mat,seg=8,p=R){
    const A = new THREE.Vector3(...a), D = new THREE.Vector3(...b).sub(A), L = D.length();
    const m = add(cyl(r,r,L,seg),mat,a[0]+D.x/2,a[1]+D.y/2,a[2]+D.z/2,p);
    m.quaternion.setFromUnitVectors(UP, D.normalize()); return m;
  }
  function bar(a,b,w,h,mat,p=R){
    const A = new THREE.Vector3(...a), D = new THREE.Vector3(...b).sub(A), L = D.length();
    const m = add(box(L,h,w,0.01),mat,a[0]+D.x/2,a[1]+D.y/2,a[2]+D.z/2,p);
    m.quaternion.setFromUnitVectors(XX, D.normalize()); return m;
  }
  // wall-face group: local +z = outward normal, local x along the wall, y up
  // '+x': u -> world z = -u ; '-x': u -> z = u ; '+z': u -> x = u ; '-z': u -> x = -u
  function face(x,z,n,p=R){ const g = group(x,0,z,p); g.rotation.y = {'+x':PI/2,'-x':-PI/2,'+z':0,'-z':PI}[n]; return g; }
  function win(g,u,y0,w,h,o={}){
    B(w+0.16,h+0.16,0.1,C.frame,u,y0-0.08,0,g,0.02);
    B(w,h,0.04,C.glass,u,y0,0.05,g,0.005);
    if(w>0.85) B(0.05,h,0.03,C.frame,u,y0,0.075,g,0);
    if(h>1.1) B(w,0.05,0.03,C.frame,u,y0+h*0.6,0.075,g,0);
    B(w+0.3,0.08,0.18,C.stone,u,y0-0.17,0.06,g,0.015);                 // sill
    B(w+0.34,0.2,0.07,o.hdr||C.brickD,u,y0+h+0.08,0.03,g,0.01);         // soldier-course header
    if(o.ac){ B(0.92,0.4,0.16,C.acu,u,y0-0.7,0.06,g,0.02); B(0.8,0.26,0.03,C.grille,u,y0-0.63,0.145,g,0); }
  }
  function door(g,u,y0,mat=C.door,w=0.95,h=2.15){
    B(w+0.18,h+0.1,0.1,C.frame,u,y0,0,g,0.02);
    B(w,h,0.05,mat,u,y0,0.06,g,0.01);
    B(0.05,0.05,0.1,C.metal,u+w*0.36,y0+1.0,0.1,g,0);
  }

  // =====================================================================
  // LAYOUT
  // =====================================================================
  const XC = -1, HW = 9, WW = 2.5;               // block centre x, half width, walkway width
  const BZ = 15;                                  // block half length (z -15..15)
  const FH = 3.4, FL = [0.75, 4.15, 7.55, 10.95, 14.35], EAVE = 17.75;
  const RUN = 12, RISE = 5.2, RY0 = EAVE + 0.45, RIDGE = BZ + 0.5 - RUN;   // roof: ridge half length 3.5
  const ang = Math.atan2(RISE, RUN);
  const roofAt = d => RY0 + RISE*(1 - d/RUN);    // roof surface height at plan distance d from the eave line (d measured inward = RUN - dist)
  const bays = [...Array(8)].map((_,i) => -BZ + 1.875 + 3.75*i);
  const lines = [...Array(9)].map((_,i) => -BZ + 3.75*i);

  // ---------- base pad + plinth ----------
  B(30,0.15,40,C.concD,0,0,0,R,0.02);                                   // thin lot pad, underside y=0
  B(24.8,0.6,39.4,C.conc,XC,0.15,0,R,0.03);                             // building plinth (x -13.4..11.4)
  for(const s of [-1,1]) B(24.9,0.12,0.1,C.concD,XC,0.3,s*19.72,R,0.01);
  // ---------- main block ----------
  B(HW*2,EAVE-FL[0],BZ*2,C.brick,XC,FL[0],0,R,0.04);

  // =====================================================================
  // LONG FACADES + WALKWAYS (mirrored front / back)
  // =====================================================================
  for(const s of [1,-1]){
    const xw = XC + s*HW, xo = XC + s*(HW+WW), xc = XC + s*(HW+WW-0.3);
    const fc = face(xw, 0, s>0 ? '+x' : '-x');
    const U = z => s>0 ? -z : z;                                         // world z -> local u
    // pilasters, base course, floor bands, top cornice
    for(const z of lines) B(0.45,EAVE-FL[0]-0.05,0.08,C.brickL,U(z),FL[0],0.03,fc,0.01);
    B(BZ*2+0.1,0.9,0.1,C.brickD,0,FL[0],0.04,fc,0.01);
    for(const f of FL.slice(1)) B(BZ*2+0.1,0.22,0.09,C.brickD,0,f-0.12,0.04,fc,0.01);
    B(BZ*2+0.1,0.35,0.12,C.stone,0,EAVE-0.4,0.05,fc,0.01);
    for(const f of FL) for(const z of bays){
      if(f===FL[0] && Math.abs(z)<4 && s>0) continue;                    // lobby behind portico
      door(fc, U(z)-0.85, f);
      B(0.24,0.14,0.04,C.white,U(z)-0.85,f+2.38,0.06,fc,0);            // room plate
      win(fc, U(z)+0.75, f+0.95, 1.1, 1.4, {ac:true});
      B(0.18,0.18,0.1,C.lamp,U(z)-0.05,f+2.4,0.05,fc,0.01);            // porch light
      B(0.1,0.06,0.08,C.frame,U(z)-0.05,f+2.34,0.04,fc,0);
    }
    // walkway slabs (floors 2-5)
    for(const f of FL.slice(1)){
      B(WW+0.1,0.3,BZ*2,C.conc,XC+s*(HW+WW/2),f-0.3,0,R,0.02);
      B(0.1,0.38,BZ*2,C.concD,xo+s*0.02,f-0.36,0,R,0.01);             // slab edge band
      for(const z of bays){ const t = B(3.1,0.2,0.05,team,xo+s*0.08,f-0.31,z,R,0.01); t.rotation.y = PI/2; }
      // railing
      const xr = xo - s*0.12;
      B(0.09,0.07,BZ*2,C.frame,xr,f+1.0,0,R,0.01);
      B(0.06,0.05,BZ*2,C.frame,xr,f+0.12,0,R,0.01);
      for(let z=-BZ+0.6; z<=BZ-0.59; z+=1.25) B(0.07,1.0,0.07,C.frame,xr,f,z,R,0.01);
      for(let z=-BZ+0.3; z<BZ-0.2; z+=0.3) B(0.03,0.85,0.03,C.frame,xr,f+0.17,z,R,0);
      // soffit lights under slab
      for(const z of bays) B(0.4,0.06,0.4,C.lamp,XC+s*(HW+1.2),f-0.36,z,R,0.01);
    }
    // columns (plinth to eave)
    for(const z of lines){
      if(Math.abs(z)>=BZ) continue;
      B(0.4,EAVE-FL[0],0.4,C.trim,xc,FL[0],z,R,0.03);
      B(0.56,0.6,0.56,C.brickD,xc,FL[0],z,R,0.02);
      B(0.54,0.2,0.54,C.stone,xc,EAVE-0.2,z,R,0.02);
    }
    // ground-floor walkway kerb + light bollard-free edge strip
    B(0.3,0.1,BZ*2,C.concD,xo-s*0.1,FL[0],0,R,0.01);
    // downpipes on columns
    for(const z of [-7.5,7.5]){
      Cy(0.09,EAVE-FL[0]-0.2,C.trim,xc+s*0.29,FL[0],z+0.25,8);
      for(const f of FL) B(0.08,0.06,0.2,C.trim,xc+s*0.24,f+1.5,z+0.25,R,0);
      B(0.4,0.1,0.25,C.trim,xc+s*0.29,FL[0],z+0.25,R,0.01);
    }
  }

  // =====================================================================
  // GABLE-END WALLS (between the stair towers)
  // =====================================================================
  for(const sz of [1,-1]){
    const fc = face(0, sz*BZ, sz>0 ? '+z' : '-z'), U = x => sz>0 ? x : -x;
    const xs = [XC-4.6, XC-1.6, XC+1.6, XC+4.6];
    for(const f of FL) for(const x of xs) win(fc, U(x), f+0.95, 1.0, 1.4, {ac: x===xs[0] || x===xs[3]});
    B(14,0.9,0.1,C.brickD,U(XC),FL[0],0.04,fc,0.01);
    for(const f of FL.slice(1)) B(14,0.22,0.09,C.brickD,U(XC),f-0.12,0.04,fc,0.01);
    B(14,0.35,0.12,C.stone,U(XC),EAVE-0.4,0.05,fc,0.01);
    for(const x of [XC-6.1, XC-3.1, XC, XC+3.1, XC+6.1]) if(Math.abs(x-XC)>0.1) B(0.4,EAVE-FL[0]-0.5,0.08,C.brickL,U(x),FL[0]+0.9,0.03,fc,0.01);
    // unit crest panel high on the gable
    B(1.4,6.2,0.08,C.stone,U(XC),FL[2]+0.6,0.04,fc,0.02);
    B(1.1,5.9,0.06,team,U(XC),FL[2]+0.75,0.09,fc,0.01);
    Cy(0.38,0.06,C.white,U(XC),FL[3]+0.3,0.12,16,fc).rotation.x = PI/2;
  }

  // =====================================================================
  // HIPPED STANDING-SEAM ROOF
  // =====================================================================
  const RX0 = XC-RUN, RX1 = XC+RUN, RZ = BZ+0.5;
  B(RUN*2,0.45,RZ*2,C.trim,XC,EAVE,0,R,0.03);                           // fascia / soffit slab
  K.frustum([[RX0,-RZ],[RX1,-RZ],[RX1,RZ],[RX0,RZ]], [[XC-0.02,-RIDGE],[XC+0.02,-RIDGE],[XC+0.02,RIDGE],[XC-0.02,RIDGE]], RY0, RY0+RISE, C.roof);
  // gutters with team segments on the fascia
  for(const s of [1,-1]){
    B(0.2,0.18,RZ*2,C.trim,XC+s*(RUN+0.08),EAVE+0.05,0,R,0.02);
    for(let i=0;i<8;i++) B(0.04,0.24,3.2,team,XC+s*(RUN+0.19),EAVE+0.1,-12.6+i*3.6,R,0.005);
    B(RUN*2,0.18,0.2,C.trim,XC,EAVE+0.05,s*(RZ+0.08),R,0.02);
    for(let i=0;i<6;i++) B(3.0,0.24,0.04,team,XC-9.5+i*3.8,EAVE+0.1,s*(RZ+0.19),R,0.005);
  }
  // seams on long slopes (run along x)
  for(let z=-RZ+0.4; z<=RZ-0.39; z+=0.62){
    const inset = Math.max(0, Math.abs(z)-RIDGE), L = RUN - inset - 0.1;
    if(L < 0.4) continue;
    for(const s of [1,-1]){
      const dm = inset + L/2;                                            // plan distance of seam centre from ridge line
      const m = add(box(L/Math.cos(ang),0.06,0.05,0.01), C.seam, XC+s*dm, RY0+RISE*(1-dm/RUN)+0.04, z);
      m.rotation.z = -s*ang;
    }
  }
  // seams on end slopes (run along z)
  for(let x=RX0+0.4; x<=RX1-0.39; x+=0.62){
    const inset = Math.abs(x-XC), L = RUN - inset - 0.1;
    if(L < 0.4) continue;
    for(const s of [1,-1]){
      const dm = RIDGE + inset + L/2, d = dm - RIDGE;
      const m = add(box(0.05,0.06,L/Math.cos(ang),0.01), C.seam, x, RY0+RISE*(1-d/RUN)+0.04, s*dm);
      m.rotation.x = s*ang;
    }
  }
  // ridge + hip caps
  B(0.5,0.16,RIDGE*2+0.4,C.cap,XC,RY0+RISE-0.06,0,R,0.02);
  for(const s of [1,-1]) for(const sz of [1,-1]) bar([XC+s*RUN,RY0+0.06,sz*RZ],[XC,RY0+RISE+0.06,sz*RIDGE],0.4,0.14,C.cap);
  // team band ring on every slope (constant height above the eaves, segmented)
  {
    const e = 3.4, y = RY0 + RISE*e/RUN + 0.09, wb = 1.6/Math.cos(ang);
    for(const s of [1,-1]){
      for(const z of [-9,-4.5,0,4.5,9]){
        const m = add(box(wb,0.05,3.8,0.01), team, XC+s*(RUN-e), y, z);
        m.rotation.z = -s*ang;
      }
      for(const dx of [-5,0,5]){
        const m = add(box(3.8,0.05,wb,0.01), team, XC+dx, y, s*(RZ-e));
        m.rotation.x = s*ang;
      }
    }
  }
  // ridge vents + plumbing stacks
  for(const z of [-2.4,0,2.4]){ B(0.9,0.35,0.9,C.cap,XC,RY0+RISE+0.05,z,R,0.03); B(1.1,0.08,1.1,C.seam,XC,RY0+RISE+0.4,z,R,0.02); }
  for(const s of [1,-1]) for(const z of [-9,-3,3,9]){
    const d = 7.5; Cy(0.09,0.7,C.dark,XC+s*d,RY0+RISE*(1-d/RUN)-0.1,z,8); Cy(0.13,0.08,C.dark,XC+s*d,RY0+RISE*(1-d/RUN)+0.55,z,8);
  }

  // =====================================================================
  // STAIR TOWERS (four, one at each end of each walkway)
  // =====================================================================
  const TH = 21.0;
  function tower(s, sz){
    const xa = XC + s*7, xb = XC + s*12, xm = (xa+xb)/2, zi = sz*BZ, zo = sz*19.4, zm = (zi+zo)/2;
    const w = 5, d = 4.4;
    B(w,TH-FL[0],d,C.brick,xm,FL[0],zm,R,0.04);
    // corner piers (quoins)
    for(const x of [xa,xb]) for(const z of [zi,zo]) B(0.55,TH-FL[0]-0.6,0.55,C.brickL,x-s*0.2*Math.sign(x-xm)*0+ (x===xa? s*0.2 : -s*0.2),FL[0],z+(z===zi? sz*0.2 : -sz*0.2),R,0.02);
    B(w+0.2,0.9,d+0.2,C.brickD,xm,FL[0],zm,R,0.02);                      // base course
    B(w+0.35,0.4,d+0.35,C.stone,xm,TH-0.4,zm,R,0.03);                    // cornice
    B(w+0.1,0.6,d+0.1,C.brick,xm,TH,zm,R,0.03);                          // parapet
    B(w+0.3,0.15,d+0.3,C.stone,xm,TH+0.6,zm,R,0.02);
    // team band ring near the top
    B(w+0.12,0.7,0.06,team,xm,TH-1.4,zo+sz*0.04,R,0.01);
    B(w+0.12,0.7,0.06,team,xm,TH-1.4,zi-sz*0.04,R,0.01);
    B(0.06,0.7,d+0.12,team,xa-s*0.04,TH-1.4,zm,R,0.01);
    B(0.06,0.7,d+0.12,team,xb+s*0.04,TH-1.4,zm,R,0.01);
    // hipped cap roof
    K.frustum([[xm-2.4,zm-2.1],[xm+2.4,zm-2.1],[xm+2.4,zm+2.1],[xm-2.4,zm+2.1]],
              [[xm-0.5,zm-0.3],[xm+0.5,zm-0.3],[xm+0.5,zm+0.3],[xm-0.5,zm+0.3]], TH+0.75, TH+2.7, C.roof);
    B(1.1,0.14,0.7,C.cap,xm,TH+2.65,zm,R,0.02);
    Cy(0.06,1.4,C.galv,xm,TH+2.75,zm,8); Cy(0.12,0.12,C.lamp,xm,TH+4.15,zm,8);   // beacon mast
    // outer end face: tall stairwell glazing
    const fo = face(xm, zo, sz>0 ? '+z' : '-z'), Uo = x => sz>0 ? x-xm : xm-x;
    B(1.9,TH-3.6,0.12,C.stone,0,1.8,0.03,fo,0.02);
    B(1.6,TH-4.0,0.06,C.glass,0,2.0,0.1,fo,0.005);
    for(let y=2.0; y<=TH-2.0+0.01; y+=1.7) B(1.62,0.08,0.06,C.frame,0,y,0.13,fo,0);
    B(0.06,TH-4.0,0.06,C.frame,0,2.0,0.13,fo,0);
    for(const u of [-1.6,1.6]) for(const f of FL) win(fo, u, f+1.0, 0.5, 1.2);
    // outward side face: entry door + canopy + landing windows
    const fs = face(s>0 ? xb : xa, zm, s>0 ? '+x' : '-x'), Us = z => s>0 ? -(z-zm) : (z-zm);
    door(fs, 0, FL[0], team, 1.6, 2.3);
    B(2.4,0.18,1.2,C.trim,0,FL[0]+2.55,0.6,fs,0.02);
    for(const u of [-1.05,1.05]) bar([u,FL[0]+2.62,1.15],[u,FL[0]+3.6,0.05],0.06,0.06,C.frame,fs);
    B(0.3,0.2,0.12,C.lamp,0,FL[0]+3.0,0.06,fs,0.01);
    for(const f of FL.slice(1)) win(fs, 0, f+0.9, 0.8, 1.2);
    win(fs, 0, FL[4]+3.5-0.3, 0.8, 0.9);
    // inner side face (towards the other tower)
    const fi = face(s>0 ? xa : xb, zm+sz*0.6, s>0 ? '-x' : '+x');
    for(const f of FL) win(fi, 0, f+1.2, 0.7, 1.2);
    // walkway doors on the inner end face
    const fw = face(XC+s*(HW+1.25), zi, sz>0 ? '-z' : '+z');
    for(const f of FL) door(fw, 0, f, C.frame, 1.4, 2.2);
    for(const f of FL) B(0.6,0.3,0.06,C.white,0,f+2.5,0.06,fw,0.01);   // exit sign blank
    // landing louvre vents on the outer face
    for(const u of [-1.6,1.6]){ B(0.7,0.5,0.08,C.grille,u,TH-3.0,0.04,fo,0.01); for(let k=0;k<4;k++) B(0.7,0.04,0.12,C.metal,u,TH-2.95+k*0.12,0.06,fo,0); }
  }
  for(const s of [1,-1]) for(const sz of [1,-1]) tower(s, sz);

  // =====================================================================
  // ENTRANCE PORTICO (front, +X) with unit sign + flagpole
  // =====================================================================
  const PX0 = XC+HW+WW, PX1 = 14.6, PZ = 5.4, PT = FL[3]-0.3, PE = 1.5;    // entablature from PT to PT+PE
  B(PX1-PX0+0.8,0.6,13,C.conc,(PX0+PX1)/2+0.4,0.15,0,R,0.03);               // portico deck (x ~10.1..15)
  for(let i=0;i<2;i++) B(0.4,0.3*(i+1),12,C.concD,15-0.2-0.4*i,0.15,0,R,0.02); // front steps
  B(12,0.12,0.1,C.concD,14.0,0.75,0,R,0.01).rotation.y = PI/2;
  for(const z of [-4.5,-1.5,1.5,4.5]){
    B(0.9,0.5,0.9,C.stone,PX1-0.6,FL[0],z,R,0.03);
    B(0.7,PT-FL[0]-0.5,0.7,C.trim,PX1-0.6,FL[0]+0.5,z,R,0.03);
    B(0.9,0.35,0.9,C.stone,PX1-0.6,PT-0.35,z,R,0.03);
    for(let k=0;k<3;k++) B(0.04,PT-FL[0]-1.0,0.04,C.stone,PX1-0.6+0.36,FL[0]+0.75,z-0.2+k*0.2,R,0);  // fluting
  }
  B(PX1-PX0,PE,PZ*2,C.trim,(PX0+PX1)/2,PT,0,R,0.03);                         // entablature
  B(PX1-PX0+0.3,0.3,PZ*2+0.3,C.stone,(PX0+PX1)/2,PT+PE,0,R,0.03);            // cornice
  for(let i=0;i<14;i++) B(0.2,0.2,0.3,C.stone,PX1+0.05,PT+PE-0.2,-5.2+i*0.8,R,0.01);   // dentils
  // unit sign panel (team colour) on the front of the entablature
  B(0.08,1.15,7.4,C.frame,PX1+0.04,PT+0.18,0,R,0.01);
  B(0.06,0.95,7.1,team,PX1+0.1,PT+0.28,0,R,0.01);
  for(const [z,w] of [[-1.9,2.6],[1.2,2.2],[2.9,0.6]]) B(0.04,0.22,w,C.white,PX1+0.15,PT+0.64,z,R,0);
  B(0.04,0.14,4.6,C.white,PX1+0.15,PT+0.38,-0.4,R,0);
  Cy(0.36,0.05,C.white,PX1+0.15,PT+0.76,-3.25,16).rotation.z = PI/2;
  Cy(0.24,0.06,team,PX1+0.18,PT+0.76,-3.25,16).rotation.z = PI/2;
  for(const s of [-1,1]){ B(0.08,1.0,0.06,team,PX0+1.9,PT+0.25,s*(PZ+0.04),R,0.01); }
  // portico hip roof
  K.frustum([[PX0,-PZ-0.2],[PX1+0.2,-PZ-0.2],[PX1+0.2,PZ+0.2],[PX0,PZ+0.2]],
            [[PX0,-3.6],[PX1-1.6,-3.6],[PX1-1.6,3.6],[PX0,3.6]], PT+PE+0.3, PT+PE+1.6, C.roof);
  // lobby doors + transom behind the portico
  const lf = face(XC+HW, 0, '+x');
  for(const u of [-1.2,1.2]) door(lf, u, FL[0], C.glass, 1.8, 2.6);
  B(4.4,0.9,0.08,C.glass,0,FL[0]+2.85,0.05,lf,0.005); B(4.6,1.1,0.06,C.frame,0,FL[0]+2.75,0.01,lf,0.01);
  for(const u of [-2.6,2.6]) B(0.3,0.3,0.14,C.lamp,u,FL[0]+2.6,0.07,lf,0.01);
  B(5.0,0.25,0.5,C.stone,0,FL[0]+3.85,0.25,lf,0.02);
  // soffit lights under portico
  for(const z of [-3,0,3]) B(0.5,0.06,0.5,C.lamp,PX1-2,PT-0.06,z,R,0.01);
  // flagpole on the deck, braced to the portico, team banner
  const FPX = PX1-0.3, FPZ = -(PZ+0.75), FTOP = 25.5;
  B(0.6,0.3,0.6,C.stone,FPX,FL[0],FPZ,R,0.02);
  Cy(0.11,FTOP-FL[0]-0.3,C.galv,FPX,FL[0]+0.3,FPZ,10,R,0.14);
  add(new THREE.SphereGeometry(0.2,10,8),C.gold,FPX,FTOP+0.15,FPZ);
  for(const y of [PT+0.3, PT+PE-0.3]) bar([FPX,y,FPZ],[FPX-0.5,y,-PZ+0.02],0.1,0.1,C.galv);
  B(0.05,1.8,3.0,team,FPX,FTOP-2.0,FPZ-1.6,R,0.01);
  B(0.04,0.05,0.25,C.galv,FPX,FTOP-0.3,FPZ-0.12,R,0); B(0.04,0.05,0.25,C.galv,FPX,FTOP-2.1,FPZ-0.12,R,0);
  B(0.07,0.06,3.0,C.white,FPX,FTOP-0.36,FPZ-1.6,R,0);
}});
