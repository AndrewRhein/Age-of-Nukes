registerVehicle({ id:'2s4-tyulpan', nation:'Russia', name:'2S4 Tyulpan', role:'Very heavy 240 mm self-propelled mortar', build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, group, paint, M, mats} = K;
  const body = paint(0x55603a);
  const bodyD = paint(0x434c2e);
  const metal = M(0x3c3f3f, {roughness:0.7});
  const gun = paint(0x515b37);
  const team = mats.team;
  const PI = Math.PI;

  // rotated box helper
  function bx(w,h,d,mat,x,y,z,rz=0,ry=0,rx=0,parent,bev){
    const m = add(box(w,h,d,bev===undefined?0.04:bev), mat, x,y,z, parent);
    m.rotation.set(rx,ry,rz); return m;
  }
  // cylinder along an arbitrary axis
  function cz(r1,r2,len,mat,x,y,z,seg=12,parent){ const m = add(cyl(r1,r2,len,seg), mat, x,y,z, parent); m.rotation.x = PI/2; return m; }
  function rod(a, b, r, mat, seg=8, parent){
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
    const d = B.clone().sub(A), L = d.length();
    const m = add(cyl(r,r,L,seg), mat, (A.x+B.x)/2,(A.y+B.y)/2,(A.z+B.z)/2, parent);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0), d.normalize());
    return m;
  }

  // ================= HULL =================
  // lower hull (between the tracks)
  extrude([[-4.2,0.48],[3.85,0.48],[4.3,0.95],[4.3,1.2],[-4.2,1.2]], 2.08, body, 0, undefined, 0.05);
  // upper hull / superstructure over the tracks
  extrude([[-4.25,1.16],[4.3,1.16],[4.3,1.3],[3.55,1.98],[-4.25,1.98]], 3.1, body, 0, undefined, 0.05);
  // fenders
  for(const s of [-1,1]){
    bx(8.45,0.04,0.12,metal, 0.0,1.15, s*1.58, 0,0,0, undefined, 0.01);
    // front mudflap (angled) and rear mudflap
    bx(0.04,0.32,0.5,bodyD, 4.25,1.02, s*1.32, -0.35);
    bx(0.04,0.3,0.5,bodyD, -4.22,1.02, s*1.32, 0.2);
  }
  // hull lower glacis seam & bulldozer blade under the nose
  bx(0.12,0.42,2.5,metal, 4.33,0.72,0, -0.5);
  for(const s of [-1,0,1]) bx(0.32,0.1,0.12,metal, 4.15,0.78, s*0.8, -0.5);
  bx(0.08,0.1,2.6,metal, 4.42,0.52,0, 0,0,0, undefined, 0.02);

  // ---- driver/commander cab (front-left) ----
  const cabZ = -0.97, cabW = 1.16;
  extrude([[4.05,1.53],[3.72,2.4],[2.45,2.46],[2.22,2.3],[2.22,1.95],[3.58,1.95]], cabW, body, cabZ, undefined, 0.04);
  // front face: windscreen ports with open armoured shutters
  const nf = [0.927, 0.373], aF = 0.382;
  for(const z of [cabZ-0.3, cabZ+0.3]){
    const px = 3.885 + nf[0]*0.02, py = 1.965 + nf[1]*0.02;
    bx(0.05,0.34,0.42,mats.glass, px,py,z, aF);
    bx(0.05,0.42,0.5,metal, px-nf[0]*0.015,py-nf[1]*0.015,z, aF, 0,0, undefined, 0.01); // frame
    // shutter hinged at top, propped open forward
    const hx = 3.80 + nf[0]*0.04, hy = 2.2 + nf[1]*0.04;
    bx(0.4,0.04,0.5,bodyD, hx+0.17,hy+0.07,z, 0.38);
    bx(0.05,0.05,0.52,metal, hx,hy,z, 0,0,0, undefined, 0.01); // hinge bar
  }
  // side vision port on cab left
  bx(0.4,0.2,0.04,mats.glass, 3.1,2.15,-1.57);
  bx(0.5,0.28,0.04,metal, 3.1,2.15,-1.56);
  // driver hatch + periscopes
  cz(0.29,0.29,0.06,bodyD, 3.25,2.47,cabZ+0.1, 14).rotation.x = 0;
  bx(0.14,0.06,0.08,metal, 3.25,2.5,cabZ+0.42);
  for(const dz of [-0.28,0,0.28]) bx(0.08,0.12,0.18,mats.glass, 3.62,2.47,cabZ+dz, -0.1);
  for(const dz of [-0.28,0,0.28]) bx(0.12,0.15,0.22,metal, 3.56,2.46,cabZ+dz, -0.1, 0,0, undefined, 0.02);
  // commander cupola (raised, behind driver) with PKT
  const cupX = 2.78;
  add(cyl(0.38,0.42,0.24,14), body, cupX,2.57,cabZ);
  add(cyl(0.3,0.3,0.06,14), bodyD, cupX,2.72,cabZ);
  for(let i=0;i<5;i++){ const a = i/5*PI*2+0.6; bx(0.1,0.12,0.16,mats.glass, cupX+Math.cos(a)*0.4,2.6,cabZ+Math.sin(a)*0.4, 0,-a); }
  // MG mount: pintle + cradle + PKT + ammo box
  add(cyl(0.05,0.05,0.25,8), metal, cupX-0.05,2.85,cabZ-0.25);
  bx(0.3,0.1,0.12,metal, cupX+0.02,2.97,cabZ-0.25);
  const mg = cz(0.035,0.035,1.0,mats.dark, cupX+0.45,3.0,cabZ-0.25, 8); mg.rotation.set(0,0,PI/2);
  bx(0.45,0.12,0.1,mats.dark, cupX+0.05,3.0,cabZ-0.25);
  bx(0.18,0.16,0.14,bodyD, cupX-0.05,2.97,cabZ-0.12);
  add(cyl(0.05,0.04,0.1,8), mats.dark, cupX+0.98,3.0,cabZ-0.25).rotation.z = PI/2;
  // antennas on bases (cab rear)
  for(const [x,z,h] of [[2.35,-1.4,2.6],[2.35,-0.55,2.0]]){
    add(cyl(0.07,0.09,0.12,8), metal, x,2.36,z);
    add(cyl(0.012,0.018,h,5), mats.dark, x,2.42+h/2,z);
  }

  // ---- engine compartment (front-right & behind cab): grilles ----
  function grille(x0,x1,z0,z1,y){
    const w = x1-x0, d = z1-z0;
    bx(w,0.05,d,metal, (x0+x1)/2,y+0.025,(z0+z1)/2, 0,0,0, undefined, 0.015);
    const n = Math.round(w/0.24);
    for(let i=0;i<n;i++) bx(0.05,0.05,d-0.08,mats.dark, x0+0.08+i*(w-0.16)/(n-1), y+0.07,(z0+z1)/2, 0,0,0, undefined, 0.01);
  }
  grille(2.1,3.4,0.15,1.35,1.98);
  grille(0.9,2.0,-1.4,-0.2,1.98);
  grille(0.9,2.0,0.25,1.35,1.98);
  // exhaust box on right side
  bx(0.7,0.36,0.12,metal, 2.4,1.55,1.6);
  for(let i=0;i<3;i++) bx(0.6,0.03,0.04,mats.dark, 2.4,1.46+i*0.1,1.67, 0,0,0, undefined, 0.005);

  // ---- glacis: headlights in guards, spare track links, tow hooks ----
  const gN = [0.672,0.741], gA = 0.834;
  const onG = (x) => [x, 1.3 + (4.3-x)*0.907];
  for(const z of [0.1, 1.3]){
    const [x,y] = onG(4.05);
    bx(0.14,0.1,0.18,metal, x+gN[0]*0.05,y+gN[1]*0.05,z, gA);
    const l = cz(0.06,0.06,0.08,mats.lamp, x+gN[0]*0.12,y+gN[1]*0.06,z, 10); l.rotation.set(0,0,PI/2);
    // guard: two bars over the lamp
    for(const dz of [-0.1,0.1]) bx(0.24,0.03,0.03,metal, x+gN[0]*0.12+0.02,y+gN[1]*0.12,z+dz, 0.3, 0,0, undefined, 0.005);
    bx(0.03,0.03,0.23,metal, x+gN[0]*0.2+0.06,y+gN[1]*0.16,z, 0,0,0, undefined, 0.005);
  }
  for(let i=0;i<4;i++){ const [x,y] = onG(3.62+i*0.12); bx(0.1,0.06,0.42,mats.track, x+gN[0]*0.03,y+gN[1]*0.03,0.72, gA, 0,0, undefined, 0.015); }
  for(const z of [-0.8,0.8]){
    bx(0.18,0.14,0.08,metal, 4.33,1.1,z+0.07); bx(0.18,0.14,0.08,metal, 4.33,1.1,z-0.07);
    bx(0.16,0.12,0.08,metal, -4.3,0.95,z+0.07); bx(0.16,0.12,0.08,metal, -4.3,0.95,z-0.07);
  }

  // ---- roof: ammunition hatches, centre trough, travel lock ----
  bx(5.9,0.04,0.7,mats.dark, -1.3,1.985,0, 0,0,0, undefined, 0.01);
  for(const s of [-1,1]) bx(5.9,0.07,0.06,metal, -1.3,2.01,s*0.38, 0,0,0, undefined, 0.015);
  for(const s of [-1,1]) for(let i=0;i<3;i++){
    const x = -3.45 + i*1.4, z = s*0.95;
    bx(1.22,0.07,0.82,bodyD, x,2.01,z, 0,0,0, undefined, 0.015);
    cz(0.035,0.035,0.7,metal, x+0.62,2.03,z, 6);
  }
  // travel lock yoke (tube rests here on the march)
  bx(0.3,0.08,0.8,metal, 1.95,2.02,0);
  for(const s of [-1,1]) bx(0.14,0.45,0.08,metal, 1.95,2.27,s*0.33);
  bx(0.14,0.08,0.74,metal, 1.95,2.5,0);

  // ---- side detail: tow cables, grab handles, stowage, track links, stripes ----
  for(const s of [-1,1]){
    const zs = s*1.565;
    // team stripe band (segmented) along hull side
    for(let i=0;i<7;i++){
      const x0 = -3.95 + i*1.0;
      if(s>0 && x0 > 1.8) break;
      bx(0.88,0.14,0.03,team, x0+0.44,1.7,zs, 0,0,0, undefined, 0.01);
    }
    // tow cable with clamps
    rod([-3.8,1.42,s*1.58],[1.2,1.42,s*1.58], 0.03, mats.dark, 6);
    for(const x of [-3.0,-1.3,0.4]) bx(0.08,0.1,0.06,metal, x,1.42,s*1.58, 0,0,0, undefined, 0.01);
    // cable eyes
    add(new THREE.TorusGeometry(0.07,0.02,5,10), mats.dark, -3.9,1.42,s*1.58);
    add(new THREE.TorusGeometry(0.07,0.02,5,10), mats.dark, 1.3,1.42,s*1.58);
    // grab handles
    for(const x of [-2.2,-0.5]) bx(0.32,0.03,0.04,metal, x,1.9,s*1.57, 0,0,0, undefined, 0.005);
    // stowage boxes on fenders (rear)
    bx(0.9,0.32,0.06,bodyD, -2.3,1.33,s*1.6);
    for(const x of [-2.7,-1.9]) bx(0.05,0.34,0.07,metal, x,1.33,s*1.61, 0,0,0, undefined, 0.01);
    // spare track links on side
    for(let i=0;i<2;i++) bx(0.14,0.3,0.05,mats.track, 0.9+i*0.17,1.33,s*1.6, 0,0,0, undefined, 0.01);
  }
  // left side: shovel/crowbar
  bx(0.9,0.05,0.04,mats.brass, -0.9,1.33,-1.6, 0,0,0, undefined, 0.01);
  bx(0.22,0.14,0.04,metal, -0.38,1.33,-1.6, 0,0,0, undefined, 0.01);
  // jerrycans at front-left fender
  for(const x of [1.7,2.05]) bx(0.3,0.36,0.14,bodyD, x,1.35,-1.62);

  // ================= RUNNING GEAR =================
  const wheelsX = [2.95, 1.78, 0.61, -0.56, -1.73, -2.9];
  const SPR = [3.75, 0.78, 0.33], IDL = [-3.8, 0.74, 0.32];
  for(const s of [-1,1]){
    for(const x of wheelsX){
      cz(0.36,0.36,0.46,mats.rubber, x,0.45,s*1.29, 14);
      cz(0.25,0.25,0.06,metal, x,0.45,s*1.54, 12);
      cz(0.08,0.1,0.06,mats.steel, x,0.45,s*1.58, 6);
    }
    // drive sprocket (front)
    cz(SPR[2],SPR[2],0.1,metal, SPR[0],SPR[1],s*1.16, 12);
    cz(SPR[2],SPR[2],0.1,metal, SPR[0],SPR[1],s*1.44, 12);
    cz(0.39,0.39,0.06,mats.dark, SPR[0],SPR[1],s*1.3, 10);
    cz(0.13,0.15,0.14,mats.steel, SPR[0],SPR[1],s*1.55, 8);
    // idler (rear)
    cz(IDL[2],IDL[2],0.15,metal, IDL[0],IDL[1],s*1.17, 12);
    cz(IDL[2],IDL[2],0.15,metal, IDL[0],IDL[1],s*1.43, 12);
    cz(0.1,0.1,0.1,mats.steel, IDL[0],IDL[1],s*1.54, 8);
    // return rollers
    for(const x of [2.2,0.0,-2.2]){
      cz(0.09,0.09,0.24,mats.rubber, x,0.97,s*1.3, 10);
    }
    // track: inner-surface path, CCW
    const P = [[-2.9,0.09],[3.0,0.09]];
    const arc = (c,a0,a1,n) => { for(let i=0;i<=n;i++){ const a = (a0+(a1-a0)*i/n)*PI/180; P.push([c[0]+Math.cos(a)*c[2], c[1]+Math.sin(a)*c[2]]); } };
    arc(SPR,-100,90,4);
    P.push([2.2,1.07],[0,1.06],[-2.2,1.07]);
    arc(IDL,90,225,3);
    P.push([-2.9,0.09]);
    for(let i=0;i<P.length-1;i++){
      const [x0,y0] = P[i], [x1,y1] = P[i+1];
      const dx = x1-x0, dy = y1-y0, L = Math.hypot(dx,dy); if(L < 0.05) continue;
      const ux = dx/L, uy = dy/L, nx = uy, ny = -ux, a = Math.atan2(dy,dx);
      const mx = (x0+x1)/2, my = (y0+y1)/2;
      bx(L+0.04,0.05,0.5,mats.track, mx+nx*0.025,my+ny*0.025,s*1.3, a, 0,0, undefined, 0.01);
      const n = Math.max(1, Math.round(L/0.58));
      for(let k=0;k<n;k++){
        const t = (k+0.5)/n - 0.5;
        bx(L/n-0.07,0.04,0.54,mats.pad, mx+ux*t*L+nx*0.07,my+uy*t*L+ny*0.07,s*1.3, a, 0,0, undefined, 0.008);
      }
    }
  }

  // ================= REAR: crane, loading tray, crew platforms =================
  // crew platforms at both rear corners
  for(const s of [-1,1]){
    bx(0.62,0.05,0.75,metal, -4.56,1.2,s*1.2, 0,0,0, undefined, 0.01);
    for(let i=0;i<3;i++) bx(0.6,0.02,0.03,mats.dark, -4.56,1.235,s*(0.95+i*0.25), 0,0,0, undefined, 0.004);
    bx(0.5,0.05,0.05,metal, -4.5,1.05,s*1.45, -0.5, 0,0, undefined, 0.01);
    bx(0.5,0.05,0.05,metal, -4.5,1.05,s*0.95, -0.5, 0,0, undefined, 0.01);
    // railing
    add(cyl(0.02,0.02,0.75,6), metal, -4.84,1.6,s*1.55);
    add(cyl(0.02,0.02,0.75,6), metal, -4.84,1.6,s*0.88);
    rod([-4.84,1.96,s*1.55],[-4.84,1.96,s*0.88],0.02,metal,6);
    rod([-4.84,1.96,s*1.55],[-4.25,1.96,s*1.55],0.02,metal,6);
  }
  // rear lights
  for(const s of [-1,1]){ bx(0.06,0.1,0.16,mats.red, -4.27,1.8,s*1.38); bx(0.04,0.16,0.24,metal, -4.26,1.8,s*1.38); }
  // loading crane (rear right): post, jib, hoist cable, hook
  add(cyl(0.13,0.16,0.18,10), metal, -3.55,2.07,1.15);
  add(cyl(0.09,0.09,1.1,10), bodyD, -3.55,2.71,1.15);
  rod([-3.55,3.2,1.15],[-5.05,3.0,1.15], 0.07, bodyD, 8);
  rod([-3.55,2.6,1.15],[-4.55,3.13,1.15], 0.04, metal, 6); // brace
  cz(0.08,0.08,0.06,metal, -5.08,3.0,1.15, 10);
  add(cyl(0.012,0.012,1.2,4), mats.dark, -5.13,2.4,1.15);
  bx(0.06,0.14,0.04,metal, -5.13,1.76,1.15, 0,0,0, undefined, 0.01);
  add(new THREE.TorusGeometry(0.06,0.015,5,8,PI*1.4), metal, -5.13,1.64,1.15);
  // winch drum on post
  cz(0.08,0.08,0.18,metal, -3.45,2.45,1.15, 8);
  // loading tray (left rear), hinged on the rear plate, propped on legs
  bx(1.3,0.05,0.42,metal, -4.9,1.48,-0.98, 0.05);
  for(const s of [-1,1]) bx(1.3,0.14,0.04,metal, -4.9,1.53,-0.98+s*0.21, 0.05, 0,0, undefined, 0.01);
  cz(0.04,0.04,0.48,metal, -4.27,1.5,-0.98, 6);
  rod([-5.45,1.44,-0.98],[-5.45,1.22,-0.98], 0.025, metal, 6);

  // ================= MORTAR (firing position) =================
  const BP = [-5.5, 0.0];             // baseplate centre on the ground
  const SK = [-5.5, 0.5];             // ball socket
  // baseplate: disc, raised hub, ribs, rim
  add(cyl(0.85,0.88,0.16,18), metal, BP[0],0.08,0);
  add(cyl(0.83,0.83,0.03,18), mats.steel, BP[0],0.175,0);
  add(cyl(0.3,0.46,0.22,14), metal, BP[0],0.27,0);
  for(let i=0;i<8;i++){
    const a = i/8*PI*2 + PI/8;
    const r = bx(0.5,0.16,0.07,metal, BP[0]+Math.cos(a)*0.6,0.25,Math.sin(a)*0.6, 0,-a, 0, undefined, 0.015);
  }
  add(new THREE.SphereGeometry(0.27,12,8), mats.steel, SK[0],SK[1],0);
  // transverse yoke axle joining socket and arms
  cz(0.08,0.08,1.45,mats.steel, SK[0],SK[1],0, 8);

  // two massive arms hinged at hull rear
  const H = [-4.25,1.35];
  const ax = H[0]-SK[0], ay = H[1]-SK[1], aL = Math.hypot(ax,ay), aAng = Math.atan2(ay,ax);
  for(const s of [-1,1]){
    const m = bx(aL+0.3,0.42,0.2,body, (H[0]+SK[0])/2,(H[1]+SK[1])/2,s*0.62, aAng);
    // team stripe on outer face
    bx(aL-0.25,0.12,0.03,team, (H[0]+SK[0])/2,(H[1]+SK[1])/2,s*0.735, aAng, 0,0, undefined, 0.01);
    // stripe on inner face too
    bx(aL-0.4,0.12,0.03,team, (H[0]+SK[0])/2,(H[1]+SK[1])/2,s*0.505, aAng, 0,0, undefined, 0.01);
    // hinge brackets on rear plate + pin
    bx(0.25,0.5,0.08,metal, -4.3,1.35,s*0.48);
    bx(0.25,0.5,0.08,metal, -4.3,1.35,s*0.77);
    // socket-end boss
    cz(0.16,0.16,0.24,metal, SK[0],SK[1],s*0.62, 10);
  }
  cz(0.08,0.08,1.7,mats.steel, H[0],H[1],0, 8);

  // tube group: origin at socket, local +Y up the bore, tilted 65° forward
  const elev = 65*PI/180;
  const T = group(SK[0],SK[1],0); T.rotation.z = -(PI/2 - elev);
  // breech
  add(cyl(0.29,0.3,0.7,14), gun, 0,0.4,0, T);
  add(cyl(0.32,0.32,0.08,14), metal, 0,0.22,0, T);
  add(cyl(0.31,0.31,0.08,14), metal, 0,0.72,0, T);
  add(cyl(0.25,0.29,0.2,14), gun, 0,0.85,0, T);
  // barrel
  add(cyl(0.19,0.225,7.05,16), gun, 0,4.45,0, T);
  for(const y of [3.7,5.6]) add(cyl(0.225,0.225,0.1,16), metal, 0,y,0, T);
  add(cyl(0.235,0.21,0.4,16), gun, 0,7.82,0, T);
  add(cyl(0.12,0.12,0.02,14), mats.pad, 0,8.03,0, T);
  // cradle sleeve with cheeks, trunnions
  const cr = add(box(0.62,2.2,0.66,0.06), body, 0,2.3,0, T);
  bx(0.7,0.25,0.72,metal, 0,1.25,0, 0,0,0, T);
  bx(0.7,0.25,0.72,metal, 0,3.35,0, 0,0,0, T);
  for(const s of [-1,1]){
    bx(0.5,1.5,0.06,bodyD, 0,2.35,s*0.36, 0,0,0, T);
    bx(0.1,1.3,0.03,team, 0.0,2.35,s*0.4, 0,0,0, T, 0.01);
    cz(0.12,0.12,0.5,metal, 0,2.6,s*0.62, 10, T);
    // sight box on left
  }
  bx(0.24,0.3,0.2,bodyD, -0.3,2.0,-0.42, 0,0,0, T);
  bx(0.1,0.12,0.12,mats.glass, -0.42,2.08,-0.42, 0,0,0, T);
  // loading handles/lugs near breech
  for(const s of [-1,1]) bx(0.08,0.3,0.08,metal, 0.3,0.5,s*0.22, 0,0,0, T);
  // hydraulic elevation rams: hull rear lower -> cradle trunnions
  T.updateMatrixWorld(true);
  const trn = new THREE.Vector3(0,2.6,0).applyMatrix4(T.matrix);
  for(const s of [-1,1]){
    const z = s*0.86;
    const A = [-4.2,0.78,z], B = [trn.x,trn.y,z];
    const mid = [A[0]+(B[0]-A[0])*0.55, A[1]+(B[1]-A[1])*0.55, z];
    rod(A, mid, 0.11, metal, 10);
    rod(mid, B, 0.055, mats.steel, 8);
    cz(0.13,0.13,0.14,metal, A[0],A[1],z, 10);
    cz(0.09,0.09,0.12,metal, B[0],B[1],z, 8);
    bx(0.22,0.3,0.12,metal, -4.22,0.82,z-s*0.06);
    // hydraulic line
    rod([A[0]-0.05,A[1]+0.6,z+s*0.12],[-4.22,1.0,z+s*0.12],0.02,mats.dark,5);
  }
}});
