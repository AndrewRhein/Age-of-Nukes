registerVehicle({ id:'repair-rts', name:'Repair Depot', nation:'United States', role:'Four-bay vehicle workshop with overhead gantry crane', build(K){
  const {THREE, add, box, cyl, extrude, group, paint, M, mats} = K;
  const PI = Math.PI;
  const olive = paint(0x707b48), oliveD = paint(0x5a6439), conc = paint(0xc2b698), concL = paint(0xd8cdb2), concD = paint(0x9b927c),
    roofM = paint(0x8f9389), roofD = paint(0x777b72), yel = paint(0xf0b51c), yelD = paint(0xcf9411), blk = M(0x1d1d1d), sil = paint(0xeceeea),
    silD = paint(0xb4babb), face = paint(0x31383b), white = paint(0xeae6da), red = paint(0xb03422), inner = paint(0xd9d3c0), grey = paint(0x9aa09c);
  const {team, steel, dark, glass, lamp, rubber} = mats;
  // cached boxes
  const gc = {}; const bx = (w,h,d,b=0.03) => gc[[w,h,d,b]] || (gc[[w,h,d,b]] = box(w,h,d,b));
  const B = (w,h,d,m,x,y,z,p,b) => add(bx(w,h,d,b), m, x, y, z, p);
  const cc = {}; const cy = (r,R,h,s=10) => cc[[r,R,h,s]] || (cc[[r,R,h,s]] = cyl(r,R,h,s));
  // bar between two points
  const bar = (a,b,t,m,p,round) => { const v = new THREE.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]), l = v.length();
    const o = add(round ? cyl(t/2,t/2,l,7) : box(t,l,t,0.02), m, (a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2, p);
    o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0), v.normalize()); return o; };
  // hazard board: length along local Y, faces local +Z. rot = euler for the group
  const sg = {};
  const hazard = (L,w,t,x,y,z,ry=0,rz=0,p,both) => { const g = group(x,y,z,p); g.rotation.set(0,ry,rz,'YXZ');
    B(w,L,t,yel,0,0,0,g); const s = w*0.55, k = w*0.8, pitch = s*2, n = Math.floor((L-k-s)/pitch)+1, off = -((n-1)*pitch+k+s)/2;
    if(!sg[w]) { const sh = new THREE.Shape([[-w/2,0],[w/2,k],[w/2,k+s],[-w/2,s]].map(q => new THREE.Vector2(...q))); sg[w] = new THREE.ExtrudeGeometry(sh,{depth:0.04,bevelEnabled:false}); }
    for(let i=0;i<n;i++){ add(sg[w], blk, 0, off+i*pitch, t/2, g); if(both){ const m = add(sg[w], blk, 0, off+i*pitch, -t/2, g); m.rotation.y = PI; } }
    return g; };
  // wall panel set: runs along local X, faces local +Z
  const facing = (x,y,z,ry,p) => { const g = group(x,y,z,p); g.rotation.y = ry; return g; };

  // ---------- pad ----------
  B(44,0.3,34,conc,0,0.15,0,undefined,0.05);
  for(let i=0;i<4;i++) for(let j=0;j<2;j++) B(5.6,0.06,8.2,concL,13.1+j*5.85,0.31,-12.6+i*8.4);
  // ---------- masses ----------
  const F = 10, XM = -13.5, XB = -21.5, H = 14, ZW = 16.5, HO = 18.2, bays = [-12,-4,4,12];
  B(12,H-0.3,ZW*2,olive,-7.5,(H+0.3)/2,0,undefined,0.05);                    // solid rear of workshop
  B(F+1.5,H-9.4,ZW*2,olive,(F-1.5)/2,(H+9.4)/2,0,undefined,0.05);              // over the bays
  [-8,0,8].forEach(z => B(F+1.5,9.1,1.3,inner,(F-1.5)/2,4.85,z));
  [-1,1].forEach(s => { B(F+1.5,9.1,1.15,olive,(F-1.5)/2,4.85,s*15.925); });
  B(XM-XB,HO-0.3,ZW*2,conc,(XM+XB)/2,(HO+0.3)/2,0,undefined,0.08);          // tower block at the back
  // ---------- bays ----------
  const numerals = {1:'cf',2:'abged',3:'abgcd',4:'fgbc'};
  const seg = {a:[0,0.8,1,0],g:[0,0,1,0],d:[0,-0.8,1,0],b:[0.4,0.4,0,1],c:[0.4,-0.4,0,1],f:[-0.4,0.4,0,1],e:[-0.4,-0.4,0,1]}; numerals[1] = 'bc';
  bays.forEach((z,i) => {
    // hazard frame
    [-1,1].forEach(s => { hazard(8.9,0.95,0.5,F+0.2,4.78,z+s*3.35,PI/2); });
    hazard(7.6,0.95,0.55,F+0.2,9.75,z,PI/2,PI/2);
    [-1,1].forEach(s => { const c = add(cy(0.28,0.28,1.3,12), yel, F+0.95,0.95,z+s*3.35); add(cy(0.3,0.3,0.22,12), blk, F+0.95,0.95,z+s*3.35); add(cy(0.3,0.3,0.22,12), blk, F+0.95,1.4,z+s*3.35); });
    // rolled-up shutter
    for(let k=0;k<4;k++) B(0.16,0.24,6.74,silD,F-0.45,9.2-k*0.27,z);
    B(0.22,0.18,6.74,red,F-0.45,8.15,z);
    // inside: back wall, floor, lights
    B(0.12,8.8,6.6,inner,-1.42,4.8,z); B(0.16,0.9,6.6,team,-1.33,6.4,z); B(11.3,0.08,6.5,concD,4.3,0.33,z);
    [-1,1].forEach(s => { B(11,0.03,0.16,yel,4.3,0.385,z+s*2.75); for(let k=0;k<3;k++){ B(2.4,0.14,0.34,white,0.8+k*3.3,9.28,z+s*1.7); B(2.2,0.1,0.2,lamp,0.8+k*3.3,9.18,z+s*1.7); } });
    // workbench + tool chest + shelves on back wall
    B(1.1,0.14,5.6,silD,-0.75,1.35,z); [-2.6,0,2.6].forEach(q => B(0.9,1,0.14,steel,-0.75,0.8,z+q));
    B(0.8,0.95,1.7,red,-0.8,0.85,z+1.3); for(let k=0;k<4;k++) B(0.05,0.03,1.4,sil,-0.38,0.55+k*0.22,z+1.3);
    B(0.1,1.9,5,oliveD,-1.32,3,z); for(let k=0;k<7;k++) bar([-1.2,3.7,z-2.1+k*0.7],[-1.2,2.4+(k%3)*0.35,z-2.1+k*0.7],0.13,silD);
    if(i%2===0){ // two-post lift
      [-1,1].forEach(s => { B(0.7,5.4,0.55,yel,4.6,3.05,z+s*2.35); B(1.3,0.14,0.9,steel,4.6,0.42,z+s*2.3); B(0.75,0.8,0.62,team,4.6,2.6,z+s*2.35);
        [-1,1].forEach(q => { bar([4.6,2.4,z+s*2.1],[4.6+q*1.9,2.4,z+s*0.9],0.22,steel); add(cy(0.2,0.2,0.2,10), rubber, 4.6+q*1.9,2.55,z+s*0.9); }); });
      B(0.5,0.4,5.2,yelD,4.6,5.85,z);
    } else { // service pit with bright edge
      B(7.4,0.06,1.7,blk,4.4,0.4,z); [-1,1].forEach(s => { B(7.8,0.16,0.25,yel,4.4,0.44,z+s*0.95); B(8.4,0.24,0.75,silD,4.4,0.5,z+s*1.7); }); [-1,1].forEach(s => B(0.25,0.16,2.1,yel,4.4+s*3.8,0.44,z));
    }
    // front lamps, bay number plate
    const n = facing(F+0.06,11.95,z,PI/2);
    B(6.7,2.5,0.16,team,0,0,0,n); B(2.6,2.3,0.12,white,0,0,0.12,n);
    [...numerals[i+1]].forEach(c => { const q = seg[c]; B(q[2]?1.02:0.24,q[3]?1.02:0.24,0.1,blk,q[0]*0.98,q[1],0.2,n); });
    [-1,1].forEach(s => { B(0.7,0.3,0.5,steel,s*2.3,-0.75,0.3,n); B(0.55,0.2,0.1,lamp,s*2.3,-0.78,0.57,n); for(let k=0;k<2;k++) B(1.5,0.12,0.08,white,s*2.3,0.25+k*0.45,0.1,n); });
  });
  // front piers and fascia ribs
  [-8,0,8].forEach(z => { B(0.5,13.6,0.75,concL,F+0.2,7.1,z); B(0.7,1.2,1,concD,F+0.25,0.9,z); B(0.4,0.6,0.5,steel,F+0.55,8.2,z); B(0.1,0.35,0.35,red,F+0.78,8.2,z); });
  [-1,1].forEach(s => { B(0.6,13.8,0.95,concL,F+0.1,7.15,s*16.15); });
  // ---------- side walls ----------
  [-1,1].forEach(s => { const g = facing(-1.75,0,s*ZW,s>0?0:PI);
    B(23.3,1.7,0.36,concD,0,1.15,0,g); B(23.3,0.14,0.44,concL,0,2.05,0,g);
    for(let i=0;i<44;i++) B(0.16,8.3,0.14,i%2?olive:oliveD,-11.4+i*0.53,6.3,0.05,g);
    B(23.4,1.7,0.3,team,0,11.55,0.02,g); B(23.4,0.14,0.4,white,0,12.5,0.02,g); B(23.4,0.14,0.4,white,0,10.6,0.02,g);
    for(let i=0;i<6;i++) B(0.09,1.72,0.34,oliveD,-9.7+i*3.9,11.55,0.02,g);
    for(let i=0;i<5;i++){ const x = -9.3+i*4.65;                    // tall workshop windows
      B(3.3,4.6,0.34,white,x,6.6,0.06,g); B(2.95,4.25,0.1,glass,x,6.6,0.22,g); B(3.6,0.2,0.6,concL,x,4.2,0.14,g);
      for(let k=0;k<3;k++) B(0.08,4.2,0.1,white,x-0.74+k*0.74,6.6,0.26,g); for(let k=0;k<4;k++) B(2.95,0.08,0.09,white,x,5.05+k*0.95,0.26,g);
      if(i<4){ B(0.5,13.4,0.42,olive,x+2.32,7.1,0.06,g); B(0.3,0.5,0.24,steel,x+2.32,9.4,0.34,g); B(0.24,0.12,0.18,lamp,x+2.32,9.1,0.35,g); add(cy(0.11,0.11,8.2,8), silD, x+2.7,6.2,0.32,g); B(0.4,0.4,0.3,silD,x+2.7,10.35,0.3,g); }
      B(1.5,0.9,0.12,concL,x,1.3,0.2,g); for(let k=0;k<4;k++) B(1.3,0.06,0.08,steel,x,1.02+k*0.18,0.28,g);
    }
  });
  // ---------- windows helper ----------
  const win = (g,x,y,w,h) => { B(w+0.34,h+0.34,0.22,white,x,y,0.04,g); B(w,h,0.08,glass,x,y,0.15,g); B(w+0.6,0.16,0.44,concL,x,y-h/2-0.2,0.12,g); B(0.08,h,0.08,white,x,y,0.18,g); B(w,0.08,0.08,white,x,y+h*0.18,0.18,g); B(w+0.4,0.2,0.34,concD,x,y+h/2+0.24,0.08,g); };
  const rows = [2.7,7,11.3,15.4];
  const rear = facing(XB,0,0,-PI/2);
  B(33.2,1.1,0.3,concD,0,0.85,0,rear);
  rows.forEach((y,r) => { for(let i=0;i<8;i++){ if(r===0 && i>=2 && i<=5) continue; win(rear,-14+i*4,y,2.1,2); } if(r) B(33.1,0.22,0.26,concL,0,y-1.95,0.02,rear); });
  for(let i=0;i<9;i++) B(0.7,17.2,0.36,concL,-16+i*4,9,0.04,rear);
  // rear parts-dock shutter and door
  B(6.6,4.6,0.4,concL,0,2.6,0.08,rear); for(let k=0;k<14;k++) B(5.6,0.24,0.12,silD,0,0.5+k*0.29,0.3,rear);
  [-1,1].forEach(s => hazard(4.4,0.42,0.16,s*3.05,2.5,0.36,0,0,rear)); B(7.4,0.5,0.44,team,0,5.2,0.22,rear);
  [-6,6].forEach(x => { B(1.7,2.9,0.3,concL,x,1.75,0.06,rear); B(1.2,2.4,0.1,olive,x,1.5,0.24,rear); B(0.7,0.6,0.05,glass,x,2.1,0.31,rear); B(0.08,0.2,0.12,steel,x+0.45,1.45,0.32,rear); B(1.9,0.2,0.44,steel,x,3.36,0.22,rear); });
  [-1,1].forEach(s => { const g = facing((XM+XB)/2,0,s*ZW,s>0?0:PI);
    B(8.1,1.1,0.3,concD,0,0.85,0,g); rows.forEach((y,r) => { [-2,2].forEach(x => win(g,x,y,2.1,2)); if(r) B(8.05,0.22,0.24,concL,0,y-1.95,0.02,g); });
    [-3.75,0,3.75].forEach(x => B(0.55,17.2,0.34,concL,x,9,0.03,g)); });
  // team band + cornice round the back block
  const xc = (XM+XB)/2; B(8.35,0.9,33.35,team,xc,17.55,0); B(8.8,0.35,33.8,concL,xc,18.15,0,undefined,0.06);
  // clerestory of back block above the workshop roof
  { const g = facing(XM,0,0,PI/2); for(let i=0;i<10;i++){ const z=-14.4+i*3.2; B(2.5,1.7,0.2,white,z,15.9,0.04,g); B(2.2,1.4,0.1,glass,z,15.9,0.13,g); B(0.08,1.4,0.08,white,z,15.9,0.17,g); } }
  // back roof + parapet
  B(7.5,0.14,32.5,roofD,xc,18.38,0);
  [-1,1].forEach(s => { B(8.8,0.75,0.4,concL,xc,18.65,s*16.6); B(0.4,0.75,33.6,concL,xc+s*4.2,18.65,0); });
  // ---------- rooftop units ----------
  const fanB = new THREE.BoxGeometry(1.1,0.05,0.16);
  const hvac = (x,y,z,w,d) => { B(w+0.3,0.2,d+0.3,steel,x,y+0.1,z); B(w,1.25,d,grey,x,y+0.8,z); const n = Math.max(1,Math.round(d/1.7));
    for(let i=0;i<n;i++){ const q = z-d/2+d*(i+0.5)/n; add(cy(0.68,0.68,0.2,14), silD, x,y+1.5,q); add(cy(0.56,0.56,0.06,14), blk, x,y+1.61,q); for(let k=0;k<2;k++) add(fanB, silD, x,y+1.66,q).rotation.y = k*PI/2+0.3; }
    for(let k=0;k<5;k++) [-1,1].forEach(s => B(0.06,0.09,d-0.3,steel,x+s*w/2,y+0.4+k*0.19,z)); };
  hvac(xc,18.4,-11.5,2.4,5.2); hvac(xc,18.4,-4,2.4,5.2); hvac(xc-0.3,18.4,9,2.4,3.6);
  B(3.6,3,3.8,conc,xc+0.6,19.9,13.2); B(4,0.3,4.2,concL,xc+0.6,21.5,13.2); B(3.68,0.5,3.88,team,xc+0.6,21,13.2); B(1.1,2.1,0.1,olive,xc+0.6,19.5,11.27); B(1.3,0.35,1.3,steel,xc+0.6,21.8,13.2); add(cy(0.45,0.45,0.2,12), silD, xc+0.6,22.06,13.2);
  for(let k=0;k<3;k++){ add(cy(0.3,0.3,1.2,10), silD, xc-2.5+k*1.2,19,3); add(cy(0.48,0.48,0.16,10), steel, xc-2.5+k*1.2,19.65,3); }
  // ---------- workshop roof ----------
  const RY = H; B(23.1,0.14,32.4,roofM,-1.75,RY+0.06,0);
  [-1,1].forEach(s => { B(23.9,0.7,0.5,oliveD,-1.6,RY+0.3,s*16.45); B(24,0.12,0.7,concL,-1.6,RY+0.7,s*16.45); });
  B(0.5,0.9,33.3,oliveD,F-0.05,RY+0.4,0); B(0.75,0.14,33.5,concL,F-0.05,RY+0.9,0);
  for(let i=0;i<27;i++) B(23,0.07,0.12,roofD,-1.75,RY+0.15,-14.3+i*1.1);     // standing seams
  // roof corners outside the disc: skylights + cowls
  [-1,1].forEach(s => {
    [[7.4,11.6],[7.4,8.4],[-11.6,11.8],[-11.6,8.6]].forEach(q => { B(2.7,0.5,2.3,white,q[0],RY+0.4,s*q[1]); B(2.4,0.14,2,glass,q[0],RY+0.68,s*q[1]); B(0.1,0.1,2,white,q[0],RY+0.77,s*q[1]); B(2.4,0.1,0.1,white,q[0],RY+0.77,s*q[1]); });
    [-7,-3.5,0,3.5].forEach(x => { const z = s*12.9; add(cy(0.55,0.7,1.1,12), silD, x,RY+0.6,z); add(cy(0.95,0.95,0.28,12), silD, x,RY+1.3,z); add(cy(0.3,0.95,0.4,12), silD, x,RY+1.62,z); }); });
  // ---------- giant crossed-wrenches emblem ----------
  const R = 9.4, A = 0.36, CX = -2.3, lo = RY+0.75, CY = lo+R*Math.sin(A), ca = Math.cos(A);
  { const g = new THREE.CylinderGeometry(R-0.5,R-0.5,1,48,1,true), p = g.attributes.position;
    for(let i=0;i<p.count;i++){ const x = p.getX(i)*ca; p.setX(i,x); p.setY(i, p.getY(i)>0 ? CY-0.1-x*Math.tan(A) : RY+0.05); } g.computeVertexNormals(); add(g, olive, CX,0,0);
    for(let i=0;i<48;i++){ const a = i/48*PI*2, x = Math.cos(a)*(R-0.42)*ca, z = Math.sin(a)*(R-0.42), h = CY-0.35-x*Math.tan(A)-RY; if(h>0.7){ const o = B(0.16,1,0.2,oliveD,CX+x,RY+h/2,z); o.scale.y = h; o.rotation.y = -a; } } }
  const E = group(CX,CY,0); E.rotation.z = -A;
  add(cyl(R,R,0.6,48), concL, 0,0,0,E);
  const ring = (r1,r2,h,mat,y) => { const s = new THREE.Shape(); s.absarc(0,0,r1,0,PI*2); const q = new THREE.Path(); q.absarc(0,0,r2,0,PI*2,true); s.holes.push(q); const g = new THREE.ExtrudeGeometry(s,{depth:h,bevelEnabled:false,curveSegments:24}); g.rotateX(-PI/2); return add(g,mat,0,y,0,E); };
  ring(R-0.12,R-1.35,0.22,team,0.3); add(cyl(R-1.35,R-1.35,0.12,48), face, 0,0.34,0,E); ring(R-1.3,R-1.5,0.3,white,0.3);
  for(let i=0;i<32;i++){ const a = i/32*PI*2; add(cy(0.13,0.13,0.14,8), lamp, Math.cos(a)*(R-0.7),0.57,Math.sin(a)*(R-0.7),E); }
  const wrench = (dir,y) => { const g = group(0,y,0,E); g.rotation.y = dir;   // long axis = local X; open jaw at -X (high end)
    const D = 0.55, bev = {depth:D,bevelEnabled:true,bevelThickness:0.1,bevelSize:0.1,bevelSegments:1,curveSegments:14};
    const flat = s => { const q = new THREE.ExtrudeGeometry(s,bev); q.rotateX(-PI/2); return q; };
    const h = new THREE.Shape(), r = 2.05, a0 = 0.5;                      // open jaw
    h.moveTo(Math.cos(a0)*r,Math.sin(a0)*r); h.absarc(0,0,r,a0,PI*2-a0,false); h.lineTo(0.15,-0.98); h.lineTo(-0.6,-0.5); h.lineTo(-0.6,0.5); h.lineTo(0.15,0.98); h.closePath();
    const hd = add(flat(h), sil, -5.55,0.1,0,g); hd.rotation.y = PI+0.26;
    const b = new THREE.Shape(); b.absarc(0,0,1.75,0,PI*2); const o = new THREE.Path(); for(let i=0;i<6;i++){ const a=i*PI/3; i?o.lineTo(Math.cos(a)*0.95,Math.sin(a)*0.95):o.moveTo(0.95,0); } o.closePath(); b.holes.push(o);
    add(flat(b), sil, 5.75,0.1,0,g);
    B(8.4,0.62,1.45,sil,0.1,0.42,0,g,0.1); B(5.6,0.1,0.6,silD,0.1,0.76,0,g); };
  wrench(PI/4,0.38); wrench(-PI/4,1.02);
  // ---------- finer detail ----------
  bays.forEach(z => { B(0.7,0.08,6.6,steel,F+1.15,0.32,z); for(let k=0;k<22;k++) B(0.6,0.05,0.12,silD,F+1.15,0.375,z-3.1+k*0.295);           // trench drain
    [-1,1].forEach(s => { B(0.34,1.1,0.8,oliveD,2.2,3.4,z+s*2.95); for(let k=0;k<3;k++){ const w = add(cy(0.42,0.42,0.28,12), rubber, 7+0.05*k,1.4+k*0.0,z+s*3.05); w.rotation.x = PI/2; w.position.x = 5.8+k*0.95; w.position.y = 2.6; } B(3.2,0.12,0.5,silD,6.75,2.12,z+s*3.05); }); });
  // railings round the tower roof
  const rail = (x0,z0,x1,z1,y) => { const L = Math.hypot(x1-x0,z1-z0), n = Math.round(L/1.6); for(let i=0;i<=n;i++) B(0.07,1,0.07,yel,x0+(x1-x0)*i/n,y+0.5,z0+(z1-z0)*i/n); [0.55,1].forEach(h => B(Math.abs(x1-x0)+0.07,0.07,Math.abs(z1-z0)+0.07,yel,(x0+x1)/2,y+h,(z0+z1)/2)); };
  rail(XB+0.3,-16.5,XB+0.3,10.8,19); rail(XB+0.3,-16.5,XM-0.3,-16.5,19); rail(XM+0.05,-16.5,XM+0.05,10.8,19);
  // dentil blocks under the tower cornice, brackets under the front cap
  for(let i=0;i<26;i++) B(0.3,0.36,0.4,concL,XB-0.22,16.85,-16+i*1.28);
  [-1,1].forEach(s => { for(let i=0;i<7;i++) B(0.4,0.36,0.3,concL,XB+0.7+i*1.1,16.85,s*(ZW+0.2)); });
  for(let i=0;i<30;i++) B(0.3,0.34,0.3,concL,F+0.12,13.6,-15.2+i*1.05);
  // ladder from the workshop roof to the tower, roof walkway, conduits
  [-0.3,0.3].forEach(q => B(0.08,5.3,0.08,yel,XM+0.42,16.6,13.1+q)); for(let k=0;k<12;k++) B(0.06,0.06,0.6,yel,XM+0.42,14.4+k*0.42,13.1); [15,17,18.9].forEach(y => B(0.4,0.08,0.7,yel,XM+0.22,y,13.1));
  [-1,1].forEach(s => { B(20,0.08,0.8,steel,-1.8,RY+0.24,s*14.4); for(let i=0;i<22;i++) B(0.08,0.05,0.76,silD,-11.4+i*0.91,RY+0.3,s*14.4); });
  // meter boxes, hose cabinet and pipework on the tower ends
  [-1,1].forEach(s => { const g = facing(-17.5,0,s*ZW,s>0?0:PI); B(0.5,0.9,0.2,silD,0,1.9,0.28,g); B(0.5,0.9,0.2,red,0,3.1,0.28,g); B(0.34,0.1,0.06,white,0,3.3,0.4,g); add(cy(0.08,0.08,14,8), silD, -0.44,10.1,0.12,g); });

  // ---------- gantry crane ----------
  const RZ = 15.55, RYb = 15.9, X1 = 21.2;
  [-1,1].forEach(s => { const z = s*RZ;
    B(X1-XM-0.4,0.9,0.26,yel,(X1+XM+0.4)/2,RYb,z); [-1,1].forEach(q => B(X1-XM-0.4,0.18,0.85,yel,(X1+XM+0.4)/2,RYb+q*0.48,z)); B(X1-XM-0.4,0.16,0.18,steel,(X1+XM+0.4)/2,RYb+0.63,z);
    for(let i=0;i<20;i++) B(0.1,0.8,0.7,yelD,XM+1.2+i*1.75,RYb,z);
    for(let i=0;i<6;i++){ B(0.6,1.3,0.6,yelD,XM+1.3+i*4.35,RY+0.75,z); B(1,0.16,0.95,steel,XM+1.3+i*4.35,RY+0.2,z); }
    B(0.5,1,1.1,red,X1-0.1,RYb+0.45,z); B(0.5,1,1.1,red,XM+0.7,RYb+0.45,z);
    for(let i=0;i<34;i++) [-1,1].forEach(q => B(0.13,0.09,0.13,steel,XM+0.9+i*1.02,RYb-0.36,z+q*0.27));
    // front leg tower
    const xs = [17.6,21], y0 = 1.3, y1 = 15.35;
    xs.forEach(x => { B(1.5,1.1,1.7,concD,x,0.8,z); add(bx(0.75,y1-y0,0.75), yel, x,(y0+y1)/2,z); B(1.1,0.16,1.1,steel,x,1.42,z); hazard(2.6,0.78,0.8,x,2.85,z,0,0,undefined,true); });
    for(let k=0;k<4;k++){ const a = 4.3+k*2.75, b = a+2.75; B(2.7,0.36,0.4,yelD,19.3,a,z); bar([xs[k%2],a,z],[xs[1-k%2],b,z],0.3,yelD); }
    B(4.6,0.5,0.8,yel,19.3,15.15,z); xs.forEach(x => { for(let k=0;k<4;k++) [-1,1].forEach(q => { B(0.86,0.7,0.12,yelD,x,4.3+k*2.75,z+q*0.38); B(0.12,0.12,0.1,steel,x-0.22,4.5+k*2.75,z+q*0.46); B(0.12,0.12,0.1,steel,x+0.22,4.1+k*2.75,z+q*0.46); }); [-1,1].forEach(a => [-1,1].forEach(b => add(cy(0.09,0.09,0.2,6), silD, x+a*0.44,1.55,z+b*0.44))); });
    bar([17.6,11.5,z],[13.8,15.4,z],0.45,yel); 
    // ladder on the outer face
    if(s>0){ [-0.3,0.3].forEach(q => bar([21+q,0.9,z+0.55],[21+q,16.3,z+0.55],0.08,steel)); for(let k=0;k<34;k++) B(0.6,0.05,0.05,steel,21,1.3+k*0.44,z+0.55); [3,7,11,15].forEach(y => B(0.7,0.08,0.3,steel,21,y,z+0.42)); }
  });
  // bridge
  const BX = 15.4, BY = 17.75, C = group(BX,BY,0);
  [-1,1].forEach(s => { const z = s*RZ; B(4.6,0.85,0.95,yelD,0,-0.72,z,C); [-1.7,-0.9,0.9,1.7].forEach(x => { const w = add(cy(0.36,0.36,0.5,14), steel, x,-0.98,z,C); w.rotation.x = PI/2; }); B(0.25,0.5,0.7,red,2.4,-0.72,z,C); B(0.25,0.5,0.7,red,-2.4,-0.72,z,C); });
  [-1,1].forEach(q => { const x = q*1.25; B(0.75,1.7,32.4,yel,x,0.3,0,C,0.06); B(0.95,0.14,32.5,yelD,x,1.2,0,C); B(0.95,0.14,32.5,yelD,x,-0.55,0,C); B(0.16,0.14,29,steel,x,1.33,0,C);
    B(0.1,1.05,13,team,x+q*0.4,0.35,0,C); [-1,1].forEach(s => { hazard(5.4,1.4,0.1,x+q*0.39,0.32,s*11.8,q*PI/2,PI/2,C); });
    for(let i=0;i<15;i++) if(Math.abs(-15.4+i*2.2)>6.8 === false) B(0.14,1.5,0.1,yelD,x+q*0.42,0.32,-15.4+i*2.2,C); });
  // walkway on outer girder
  B(0.9,0.1,31,steel,2.1,0.95,0,C); for(let i=0;i<16;i++){ B(0.07,1.1,0.07,yel,2.5,1.5,-15+i*2,C); bar([1.6,0.2,-15+i*2],[2.4,0.92,-15+i*2],0.1,yelD,C); } [1.5,2.05].forEach(y => B(0.07,0.07,30.1,yel,2.5,y,0,C));
  // trolley, drum, hook
  const T = group(0,1.4,2.2,C); B(3.7,0.35,3.6,steel,0,0.35,0,T); [-1.25,1.25].forEach(x => [-1.2,1.2].forEach(z => { const w = add(cy(0.3,0.3,0.24,12), dark, x,0.22,z,T); w.rotation.z = PI/2; }));
  { const d = add(cy(0.62,0.62,2.3,14), silD, 0,1.05,0,T); d.rotation.z = PI/2; for(let k=0;k<9;k++){ const c = add(cy(0.67,0.67,0.1,14), steel, -0.9+k*0.22,1.05,0,T); c.rotation.z = PI/2; } [-1.35,1.35].forEach(x => B(0.25,1.4,1.5,red,x,1,0,T)); B(1.2,0.9,0.9,team,0,0.95,-1.25,T); B(1.4,0.8,0.8,yelD,0,0.9,1.3,T); }
  [-0.35,0.35].forEach(x => [-0.3,0.3].forEach(z => bar([x,0.6,z],[x,-7.4,z],0.09,blk,T)));
  B(1.5,1.7,1.2,yel,0,-8.1,0,T,0.1); [-1,1].forEach(s => { const w = add(cy(0.62,0.62,0.14,16), blk, 0,-7.9,s*0.65,T); w.rotation.x = PI/2; B(1.52,0.24,1.22,blk,0,-8.65,0,T); });
  bar([0,-8.9,0],[0,-9.7,0],0.36,silD,T,1); { const k = add(new THREE.TorusGeometry(0.72,0.24,8,18,PI*1.45), silD, 0,-10.35,0,T); k.rotation.z = -PI*0.95; k.rotation.y = 0; }
  // operator cab hung under the bridge
  { const c = group(0,-2,-12.2,C); B(2.2,2.2,2.2,yel,0,0,0,c,0.08); B(2.3,1,2.3,glass,0,0.3,0,c); [-1,1].forEach(a => [-1,1].forEach(b => { B(0.16,1.05,0.16,yelD,a*1.1,0.3,b*1.1,c); })); B(0.3,0.6,0.3,steel,-1,1.25,0,c); B(0.3,0.6,0.3,steel,1,1.25,0,c); B(2.4,0.14,2.4,yelD,0,-1.1,0,c); }
}});
