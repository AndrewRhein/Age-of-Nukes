registerVehicle({ id:'shop-burger', name:'Drive-In Burger Restaurant', nation:'United States', role:'Shop variation: swooping striped roof under a giant hamburger', build(K){
  const {THREE, add, box, cyl, extrude, plate, group, paint, M, mats, team} = K;
  const soft = {flatShading:false, roughness:.75};
  const U = {trim:paint(0xece8dc), wall:paint(0xeadfc6), conc:paint(0xb9b2a2), conc2:paint(0xa19a8b), lane:paint(0x55565a), white:paint(0xf5f1e6), red:paint(0xc8281e), redD:paint(0x8f1b14), teal:paint(0x6fb0a8), dk:M(0x3a3c3d), steel:M(0x9a9fa1,{roughness:.5}), unit:paint(0xc4c5bf),
    amber:M(0xffc23a,{emissive:0x8a5200,roughness:.5}), glow:M(0xfff3c4,{emissive:0x8f7a3a}), blk:M(0x1b1c1e), yel:paint(0xe8b62a), lit:M(0xffe9a8,{emissive:0x5c4a18}),
    bun:paint(0xd2862f,soft), bunL:paint(0xe8b56c,soft), seed:paint(0xf7e6b4,soft), patty:paint(0x5a2f1a), pattyL:paint(0x75401f), cheese:M(0xffb51f,{roughness:.6}), tom:paint(0xd8301f,soft), tomL:paint(0xf0654a), let:paint(0x62ad2e,{side:THREE.DoubleSide}), olive:paint(0x7d9a35,soft), wood:paint(0xd9b77a)};
  // ---- small toolkit: cached boxes/cylinders, wall frames (local +Z = outward), block letters ----
  const gc = {}, BX = (w,h,d,b=0.03) => gc[[w,h,d,b]] || (gc[[w,h,d,b]] = box(w,h,d,b));
  const CY = (a,b,h,s=12) => gc['c'+[a,b,h,s]] || (gc['c'+[a,b,h,s]] = cyl(a,b,h,s));
  const B = (m,w,h,d,x,y,z,p,b) => add(BX(w,h,d,b), m, x,y,z, p);
  const C = (m,r,h,x,y,z,p,s,r2) => add(CY(r2===undefined?r:r2, r, h, s), m, x,y,z, p);
  const CZ = (m,r,h,x,y,z,p,s) => { const o = C(m,r,h,x,y,z,p,s); o.rotation.x = Math.PI/2; return o; };
  const wall = (x,y,z,ry,p) => { const g = group(x,y,z,p); g.rotation.y = ry; return g; };
  const bar = (m,t,a,b,p) => { const A = new THREE.Vector3(...a), D = new THREE.Vector3(...b).sub(A), L = D.length();
    const o = add(BX(t,+L.toFixed(3),t,0), m, 0,0,0, p); o.position.copy(A).addScaledVector(D,.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0), D.normalize()); return o; };
  const FONT = {A:'0004 0426 2644 4440 0242',B:'0006 0636 3633 0343 4340 4000',C:'4606 0600 0040',D:'0006 0626 2644 4442 4220 2000',E:'0006 0646 0333 0040',G:'4606 0600 0040 4043 4323',
    I:'2026',K:'0006 0346 0340',M:'0006 0623 2346 4640',N:'0006 0640 4046',O:'0006 0646 4640 4000',P:'0006 0646 4643 4303',R:'0006 0646 4643 4303 2340',S:'4606 0603 0343 4340 4000',T:'0646 2620',U:'0600 0040 4046',V:'0620 2046',
    H:'0006 4046 0343',L:'0600 0040',F:'0006 0646 0333',W:'0610 1023 2330 3046',
    0:'0006 0646 4640 4000',1:'2026',2:'0646 4643 4303 0300 0040',3:'0646 4640 4000 0343',4:'0603 0343 4640',5:'4606 0603 0343 4340 4000',7:'0646 4620',8:'0006 0646 4640 4000 0343',9:'4303 0306 0646 4640 4000','-':'0343','.':'2021'};
  // text centred on (x,y) in frame p, letter height h, stroke t, depth d
  const text = (str,m,h,x,y,z,p,d=0.2,t=h*.17,wf=.62,adv0) => { const w = h*wf, adv = adv0||w+t*1.9, X0 = x-(str.length-1)*adv/2-w/2;
    [...str].forEach((ch,i) => { if(FONT[ch]) FONT[ch].split(' ').forEach((s,k) => { const [a,b,c,e] = [...s].map(Number), x1=a/4*w, y1=b/6*(h-t), x2=c/4*w, y2=e/6*(h-t);
      const L = Math.hypot(x2-x1,y2-y1), o = B(m,+(L+t).toFixed(3),t,+(d+k*.006).toFixed(3), X0+i*adv+(x1+x2)/2, y-h/2+t/2+(y1+y2)/2, z, p, 0); o.rotation.z = Math.atan2(y2-y1,x2-x1); }); }); };
  // framed window: glass, frame, mullions, sill
  const win = (p,x,y,w,h,nx,ny,fr,sill,gl=mats.glass) => { B(gl,w,h,.1,x,y,.05,p); [-1,1].forEach(s => { B(fr,.14,h+.28,.2,x+s*(w/2+.07),y,.1,p); B(fr,w,.14,.2,x,y+s*(h/2+.07),.1,p); });
    for(let i=1;i<nx;i++) B(fr,.08,h,.1,x-w/2+w*i/nx,y,.1,p); for(let j=1;j<ny;j++) B(fr,w,.08,.12,x,y-h/2+h*j/ny,.1,p); if(sill) B(sill,w+.6,.16,.36,x,y-h/2-.2,.16,p); };
  // rooftop unit with two fans
  const rtu = (x,y,z,w,d,h,p) => { B(U.dk,w+.2,.2,d+.2,x,y+.1,z,p); B(U.unit,w,h,d,x,y+.2+h/2,z,p); const n = Math.max(1,Math.round(w/1.5));
    for(let i=0;i<n;i++){ const fx = x-w/2+w*(i+.5)/n, r = Math.min(w/n,d)*.38; C(U.steel,r,.16,fx,y+.26+h,z,p,14); C(mats.dark,r*.85,.06,fx,y+.36+h,z,p,14); [0,1].forEach(k => { const b = B(U.steel,r*1.6,.04,.12,fx,y+.41+h,z,p,0); b.rotation.y = .6+k*1.57; }); C(U.steel,.1,.12,fx,y+.41+h,z,p,8); }
    for(let i=0;i<5;i++) [-1,1].forEach(s => B(U.dk,w*.8,.06,.06,x,y+.45+i*h*.16,z+s*(d/2+.03),p,0)); };
  const vent = (x,y,z,h=.9,p) => { C(U.steel,.14,h,x,y+h/2,z,p,8); C(U.steel,.24,.14,x,y+h,z,p,8); };
  const skylight = (x,y,z,w,d) => { B(U.trim,w+.3,.35,d+.3,x,y+.17,z); B(mats.glass,w,.16,d,x,y+.4,z); B(U.trim,.08,.06,d,x,y+.5,z); B(U.trim,w,.06,.08,x,y+.5,z); };
  const PI = Math.PI, Y = .3;
  // roof swoop: y as a function of x (low point under the burger, big prow at the street)
  const P = x => x > -5 ? 9.2+4.8*((x+5)/26.8)**2 : 9.2+3*((x+5)/16.8)**2;
  const X0=-21.8, X1=21.6, Z0=-15.85, Z1=8.6, NS=30, sx = i => X0+(X1-X0)*i/NS;

  // ---- pad and drive-through lane ----
  B(U.conc,44,.3,32,0,.15,0);
  B(U.lane,43.4,.1,6.4,0,Y+.03,12.3); [9,15.55].forEach(z => { B(U.trim,43.6,.22,.3,0,Y+.11,z); });
  for(let i=0;i<30;i++) B(U.red,.72,.06,.34,-21.4+i*1.476,Y+.22,15.55,undefined,0);
  [-18.5,-9,9.5,17].forEach(x => { B(U.trim,1.8,.05,.4,x-.4,Y+.1,12.3,undefined,0); const s = new THREE.Shape(); s.moveTo(0,.95); s.lineTo(1.5,0); s.lineTo(0,-.95); const g = new THREE.ExtrudeGeometry(s,{depth:.05,bevelEnabled:false}); g.rotateX(-PI/2); add(g,U.trim,x+.5,Y+.075,12.3); });
  for(let i=1;i<8;i++) B(U.conc2,.08,.05,24.5,-22+i*5.5,Y+.01,-3.4,undefined,0);

  // ---- body with a top that follows the roof ----
  const BX0=-20.6, BX1=14.6, BZ0=-15, BZ1=7.6, BC=(BZ0+BZ1)/2, BD=BZ1-BZ0, BL=BX1-BX0, BM=(BX0+BX1)/2;
  { const pts=[[BX0,Y],[BX1,Y]]; for(let i=24;i>=0;i--){ const x=BX0+BL*i/24; pts.push([x,P(x)-.3]); } extrude(pts,BD,U.wall,BC,undefined,.04); }
  const S = wall(BM,Y,BZ1,0), N = wall(BM,Y,BZ0,PI), F = wall(BX1,Y,BC,PI/2), R = wall(BX0,Y,BC,-PI/2);
  // checker base, team band and trims on all sides
  [[S,BL],[N,BL],[R,BD],[F,BD]].forEach(([p,L]) => { B(U.white,L+.1,1.3,.12,0,.65,.05,p); const n=Math.round(L/.65); for(let i=0;i<n;i++) B(U.red,L/n-.02,.6,.08,-L/2+L*(i+.5)/n,i%2?.33:.95,.1,p,0);
    B(U.trim,L+.3,.16,.3,0,1.38,.1,p); B(team,L+.14,.8,.2,0,4.85,.06,p); [4.36,5.34].forEach(y => B(U.trim,L+.3,.16,.36,0,y,.1,p)); });
  // long sides
  [[S,1],[N,-1]].forEach(([p,s]) => { for(let i=0;i<8;i++){ const x=-BL/2+2.4+i*4.35; win(p,x,6.95,3.1,1.8,3,1,U.trim,U.redD); 
      if(s<0 ? i>0 : [0,2,3,7].includes(i)) win(p,x,2.95,3,2,3,1,U.trim,U.redD); B(U.red,.34,2.9,.3,x+2.17,6.95,.12,p); if(i===7) B(U.red,.34,2.9,.3,x-2.17-4.35*7,6.95,.12,p); } 
    for(let i=0;i<9;i++) B(U.trim,.3,2.9,.26,-BL/2+.25+i*4.35,2.9,.1,p); });
  // bulbs under the band, siding joints
  [[S,BL],[N,BL],[R,BD],[F,BD]].forEach(([p,L]) => { const n=Math.round(L/.9); for(let i=0;i<n;i++) C(U.glow,.09,.2,-L/2+L*(i+.5)/n,5.5,.16,p,6); if(p!==F) for(let k=0;k<5;k++) B(U.conc,L-.4,.04,.06,0,1.75+k*.5,.02,p,0); });
  // front: two-storey glass wall, entrance, awning
  [-9.4,-6.1,6.1,9.4].forEach(x => win(F,x,2.85,2.8,2.5,2,1,U.trim,null)); for(let i=0;i<7;i++) win(F,-9.6+i*3.2,7.5,2.7,3.6,2,2,U.trim,U.redD); for(let i=0;i<8;i++) B(U.red,.24,4.2,.34,-11.2+i*3.2,7.6,.14,F);
  B(mats.glass,5.6,3.2,.12,0,1.7,.12,F); [-2.8,-1.4,0,1.4,2.8].forEach(x => B(U.steel,.14,3.4,.24,x,1.75,.16,F)); B(U.steel,5.9,.16,.26,0,2.7,.16,F); B(U.steel,5.9,.2,.3,0,3.45,.16,F); [-.3,.3].forEach(x => B(U.dk,.07,1.2,.12,x,1.4,.3,F));
  for(let k=0;k<12;k++) B(k%2?U.white:U.red,.56,.16,2,-3.08+k*.56,3.75,1,F); B(U.amber,6.8,.3,.14,0,3.75,2.05,F); [-3.1,3.1].forEach(x => bar(U.steel,.08,[x,5.3,.1],[x,3.8,1.9],F));
  // rear: service doors, louvres, meters
  const door = (p,x) => { B(U.trim,1.6,2.7,.16,x,1.35,.12,p); B(U.redD,1.2,2.4,.14,x,1.22,.18,p); B(U.steel,.1,.25,.12,x+.42,1.2,.28,p); B(U.steel,1.9,.12,.6,x,2.95,.3,p); B(U.glow,.5,.2,.2,x,3.4,.12,p); };
  door(R,-7); door(R,5); door(N,-14.9+.02); [-1.5,1.2].forEach(x => { B(U.dk,2.2,2,.1,x,2.8,.05,R); for(let i=0;i<9;i++) B(U.steel,2,.09,.16,x,1.95+i*.21,.1,R,0); }); for(let i=0;i<5;i++) win(R,-8.6+i*4.3,7,3,1.8,3,1,U.trim,U.redD);
  [[-9.8],[8.6]].forEach(([x]) => { B(U.steel,.8,1.2,.35,x,2.2,.2,R); C(U.steel,.06,1.4,x,3.4,.2,R,6); }); [-10.9,10.9].forEach(x => { C(U.trim,.12,9,x,4.6,.2,R,8); });

  // ---- swooping striped roof ----
  const strip = (z0,z1,m,up,th) => { const pts=[]; for(let i=0;i<=NS;i++) pts.push([sx(i),P(sx(i))-th]); for(let i=NS;i>=0;i--) pts.push([sx(i),P(sx(i))+up]); return extrude(pts,z1-z0,m,(z0+z1)/2,undefined,0); };
  const ST=13, a0=Z0+.9, a1=Z1-.9, sw=(a1-a0)/ST;
  for(let k=0;k<ST;k++) strip(a0+k*sw,a0+(k+1)*sw,k%2?U.white:U.red,k%2?0:.07,.6);
  strip(Z0,a0,team,.22,.75); strip(a1,Z1,team,.22,.75);
  [Z0-.02,Z1+.02].forEach(z => { for(let i=0;i<NS;i++){ const a=sx(i),b=sx(i+1); bar(U.amber,.2,[a,P(a)-.62,z],[b,P(b)-.62,z]); } });
  [a0,a1].forEach(z => { for(let i=0;i<54;i++){ const x=X0+.5+i*.8; C(U.glow,.15,.24,x,P(x)+.3,z,undefined,8); } });
  // standing ribs that follow the swoop, one on each stripe joint
  for(let k=1;k<ST;k++){ const z=a0+k*sw; for(let i=0;i<NS;i++){ const a=sx(i), b=sx(i+1); if(Math.hypot((a+b)/2+5,z+3.65)>7.6) bar(U.trim,.13,[a,P(a)+.1,z],[b,P(b)+.1,z]); } }
  // front fascia sign on the prow
  const FS = wall(X1,0,(Z0+Z1)/2,PI/2), fy=P(X1)-1.05; B(U.red,Z1-Z0,3,.36,0,fy,0,FS,.08); [fy-1.5,fy+1.5].forEach(y => B(U.amber,Z1-Z0+.1,.22,.46,0,y,0,FS)); [-12.2,12.2].forEach(x => B(U.amber,.22,3.2,.46,x,fy,0,FS));
  text('BURGERS',U.glow,2.05,0,fy,.22,FS,.14,.42,.72); for(let i=0;i<40;i++) [-1.24,1.24].forEach(q => C(U.glow,.09,.12,-11.7+i*.6,fy+q,.2,FS,6)); for(let i=0;i<9;i++) B(U.steel,.14,.14,1.2,-11+i*2.75,fy-1.2,-.7,FS), bar(U.steel,.12,[-11+i*2.75,fy-1.2,-1.2],[-11+i*2.75,fy+.35,-1.9],FS);
  B(U.red,.36,2.2,Z1-Z0,X0+.1,P(X0)-.6,(Z0+Z1)/2); [-1.7,.5].forEach(q => B(U.amber,.44,.2,Z1-Z0,X0+.1,P(X0)+q,(Z0+Z1)/2));
  // V columns holding the prow, with planter-free footings
  [-13.4,-7.4,.2,6.2].forEach(z => { const t=P(18.6)-.6; B(U.conc2,1.3,.5,1.3,18.6,Y+.25,z); B(team,.9,.35,.9,18.6,Y+.65,z); [-1,1].forEach(s => bar(U.white,.42,[18.6,Y+.6,z],[18.6,t,z+s*1.9])); B(U.steel,.6,.2,4.6,18.6,t-.05,z); });
  for(let i=0;i<5;i++) for(let j=0;j<2;j++) C(U.glow,.4,.12,16.4+j*3.7,P(16.4+j*3.7)-.66,-13+i*4.7,undefined,12);

  for(let i=0;i<7;i++) for(let j=0;j<34;j++) if((i+j)%2) B(U.red,.66,.04,.66,15.1+i*.68,Y+.015,-15+j*.68,undefined,0); // checker forecourt
  // ---- roof kit: grill exhausts and units at the back ----
  [-13.2,-8.6,1.6,6.1].forEach(z => { const x=-18.2, y=P(x); B(U.dk,1.9,1,1.9,x,y+.2,z); C(U.steel,.62,1.3,x,y+1.2,z,undefined,14); C(U.dk,.85,.3,x,y+1.9,z,undefined,14); C(U.steel,.85,.35,x,y+2.2,z,undefined,14,.15); });
  rtu(-18,P(-19.3)-.2,-3.6,2.4,4.6,1.5);

  // ---- drive-through: menu boards, window bay, striped lane canopy, portal ----
  [-14.6,-11.2].forEach((x,i) => { const g=group(x-BM,2.75,.35,S); B(U.dk,3,2.6,.4,0,0,0,g); B(U.lit,2.7,.55,.08,0,.9,.22,g); B(U.redD,1.9,.2,.06,0,.9,.28,g); for(let r=0;r<3;r++) for(let c=0;c<3;c++){ B(U.white,.78,.42,.08,-.9+c*.9,.33-r*.52,.22,g); B([U.red,U.amber,U.bun][(r+c)%3],.3,.24,.06,-1.05+c*.9,.33-r*.52,.27,g); B(U.dk,.26,.06,.05,-.72+c*.9,.33-r*.52,.27,g,0); } });
  { const x=-8.6; B(U.dk,.5,1.75,.4,x,Y+.87,8.3); B(U.steel,.36,.5,.08,x,Y+1.4,8.52); C(U.yel,.13,1.1,x-.8,Y+.55,8.5,undefined,8); }
  [-1.6,5].forEach(x => { const g=group(x-BM,0,0,S); B(U.red,3.4,3.7,1.1,0,1.95,.5,g,.06); B(mats.glass,2.5,1.5,.1,0,2.35,1.06,g); [-1.3,0,1.3].forEach(q => B(U.trim,.12,1.7,.16,q,2.35,1.08,g)); [1.55,3.15].forEach(y => B(U.trim,2.8,.12,.16,0,y,1.08,g)); B(U.steel,2.7,.1,.4,0,1.42,1.2,g); B(U.glow,2.2,.24,.12,0,3.45,1.06,g); for(let i=0;i<5;i++) B(U.white,.34,.7,.06,-1.3+i*.65,.75,1.06,g); });
  const LC = x => 5.9+1.6*((x-1.7)/8)**2; // little swoop echoing the main roof
  for(let k=0;k<12;k++){ const x0=-6.3+k*1.333, pts=[[x0,LC(x0)],[x0+1.333,LC(x0+1.333)],[x0+1.333,LC(x0+1.333)+.3],[x0,LC(x0)+.3]]; extrude(pts,7.9,k%2?U.white:U.red,11.6,undefined,0); extrude(pts.map(([x,y],i)=>[x,y+(i>1?.12:-.4)]),.3,team,15.65,undefined,0); for(let q=0;q<2;q++){ const x=x0+.33+q*.66; C(U.glow,.1,.2,x,LC(x)+.5,15.65,undefined,6); } }
  [-5.4,1.7,8.8].forEach(x => { B(U.conc2,.8,.6,.6,x,Y+.3,15.5); B(U.white,.34,LC(x)-Y,.34,x,(LC(x)+Y)/2,15.5); B(U.red,.4,.5,.4,x,Y+2.4,15.5); });
  [9,15.5].forEach(z => { B(U.red,.5,5.4,.5,19.6,Y+2.7,z); B(U.conc2,.9,.5,.8,19.6,Y+.25,z); }); B(U.red,.6,1.4,7,19.6,Y+5.1,12.25); [4.4,5.8].forEach(y => B(U.amber,.7,.14,7.1,19.6,Y+y,12.25)); text('DRIVE-THRU',U.glow,.74,0,Y+5.1,.34,wall(19.6,0,12.25,PI/2),.1,.12,.52);
  B(U.yel,.2,.24,5.9,19.6,Y+3.9,12.25); for(let i=0;i<6;i++) B(U.blk,.22,.26,.45,19.6,Y+3.9,9.9+i*.95,undefined,0); [10.2,14.2].forEach(z => B(U.steel,.08,.7,.08,19.6,Y+4.2,z));
  for(let i=0;i<4;i++){ const x=[-19.5,-6.8,8,12.5][i]; C(U.yel,.17,1.1,x,Y+.55,8.3,undefined,10); C(U.red,.18,.2,x,Y+.8,8.3,undefined,10); }

  // ---- THE BURGER ----
  const Q = group(-5,10.5,-3.65), lathe = (pts,m,y,seg=44) => add(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0],p[1])),seg),m,0,y,0,Q), RR=8.2;
  C(U.white,6.6,2,0,-.7,0,Q,36); C(team,6.75,.8,0,-.35,0,Q,36); for(let i=0;i<44;i++){ const a=i/44*PI*2; C(U.glow,.14,.3,Math.cos(a)*6.75,-.86,Math.sin(a)*6.75,Q,6); }
  lathe([[0,0],[6.6,0],[7.5,.25],[8,.8],[8.15,1.4],[8,1.9],[7.7,2.15]],U.bun,0); lathe([[7.75,2.1],[7.6,2.3],[0,2.32]],U.bunL,0);
  // patty: rough rim
  { const g=new THREE.CylinderGeometry(8.25,8.25,2,60,3), p=g.attributes.position; for(let i=0;i<p.count;i++){ const x=p.getX(i),y=p.getY(i),z=p.getZ(i),r=Math.hypot(x,z); if(r>1){ const a=Math.atan2(z,x), k=1+(Math.sin(a*9)*.012+Math.sin(a*23+y*3)*.014)-(Math.abs(y)>.9?.04:0); p.setXYZ(i,x*k,y,z*k); } } g.computeVertexNormals(); add(g,U.patty,0,3.25,0,Q);
    for(let i=0;i<70;i++){ const a=i*2.4, y=2.6+((i*37)%13)/10; const o=B(U.pattyL,.18,.28,.6,Math.cos(a)*8.22,y,Math.sin(a)*8.22,Q); o.rotation.y=-a; } }
  // cheese: square slice with drooping corners
  { const g=new THREE.BoxGeometry(14.6,.32,14.6,30,1,30), p=g.attributes.position; for(let i=0;i<p.count;i++){ let x=p.getX(i),y=p.getY(i),z=p.getZ(i); const r=Math.hypot(x,z), R=8.3; if(r>R){ const e=r-R, k=(R+.18+e*.22)/r; x*=k; z*=k; y-=e*1.15; } p.setXYZ(i,x,y,z); } g.computeVertexNormals(); const c=add(g,U.cheese,0,4.42,0,Q); c.rotation.y=.06+PI/4*0; }
  for(let i=0;i<8;i++){ const a=i*PI/4+.4, x=Math.cos(a)*5.75, z=Math.sin(a)*5.75; C(U.tom,2.75,.62,x,4.88+(i%2)*.1,z,Q,22); C(U.tomL,2.4,.66,x,4.88+(i%2)*.1,z,Q,22); }
  // lettuce: ruffled skirt
  [[5.45,9.1,.42,17,0],[5.75,8.8,.36,13,1.2]].forEach(([y0,r1,amp,n,ph]) => { const seg=136, pos=[], id=[]; for(let i=0;i<=seg;i++){ const a=i/seg*PI*2; for(let j=0;j<=4;j++){ const t=j/4, r=5+(r1-5+.35*Math.sin(a*7+ph))*t; pos.push(Math.cos(a)*r, y0+amp*t*t*Math.sin(a*n+ph)-.35*t*t, Math.sin(a)*r); if(i<seg&&j<4){ const q=i*5+j; id.push(q,q+1,q+5,q+1,q+6,q+5); } } }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(pos.length/3*2),2)); g.setIndex(id); g.computeVertexNormals(); add(g,U.let,0,0,0,Q); });
  // top bun with sesame seeds
  const HB=5.2, bun=[[0,0],[7.4,0]], prof=t => [8.35*Math.cos(t)**.62, .75+HB*Math.sin(t)]; bun.push([8.1,.2],[8.33,.5]); for(let i=0;i<=16;i++) bun.push(prof(i/16*PI/2)); bun[bun.length-1][0]=0; lathe(bun,U.bun,5.75,56);
  const seedG = new THREE.SphereGeometry(1,8,6); seedG.scale(.2,.13,.36);
  for(let i=0;i<150;i++){ const a=i*2.39996, t=PI/2*(1-Math.sqrt((i+1.2)/150)*.78), [r,y]=prof(t), [r2,y2]=prof(t+.01), s=add(seedG,U.seed,Math.cos(a)*r,5.75+y,Math.sin(a)*r,Q); const n=new THREE.Vector3(-(y2-y),0,0), tx=r2-r, ty=y2-y; const nv=new THREE.Vector3(Math.cos(a)*ty,-tx,Math.sin(a)*ty).normalize(); s.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),nv); s.rotateY(i*1.7); }
  // cocktail pick: olive and team-colour topper
  C(U.wood,.17,4.4,0,13.2,0,Q,8); const ol=add(new THREE.SphereGeometry(.95,16,12),U.olive,0,12.5,0,Q); ol.scale.y=1.15; C(U.red,.3,.12,0,13.6,0,Q,10); add(new THREE.SphereGeometry(.85,16,12),team,0,14.6,0,Q); C(U.amber,.5,.2,0,13.8,0,Q,12);
}});
