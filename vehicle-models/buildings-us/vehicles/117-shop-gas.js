registerVehicle({ id:'shop-gas', name:'Gas & Service Station', nation:'United States', role:'Shop variation: fuel canopy, service bays and giant pump sign', build(K){
  const {THREE, add, box, cyl, extrude, plate, group, paint, M, mats, team} = K;
  const U = {trim:paint(0xe9e6da), wall:paint(0xd9cdb0), brick:paint(0x8f4a34), conc:paint(0xb9b2a2), conc2:paint(0xa69f90), roof:paint(0xd8d5ca), roof2:paint(0x8d8b84), canopy:paint(0xf1efe6), dk:M(0x3a3c3d), steel:M(0x8b9092,{roughness:.6}), unit:paint(0xc4c5bf),
    red:paint(0xc22a1e), redD:paint(0x8f1d15), redB:paint(0xa35a42), redC:paint(0x7a3b2a), cream:paint(0xf4ecd2), amber:M(0xffc23a,{emissive:0x8a5200,roughness:.5}), glow:M(0xfff3c4,{emissive:0x8f7a3a}), blk:M(0x1b1c1e), lit:M(0xffe9a8,{emissive:0x5c4a18}), yel:paint(0xe8b62a), door:paint(0xe4e2da), green:paint(0x2f8a4c)};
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
  const PI = Math.PI;
  // ---- pad ----
  B(U.conc,44,.3,32,0,.15,0);
  for(let i=1;i<8;i++) B(U.conc2,.08,.06,31.6,-22+i*5.5,.31,0,undefined,0);
  for(let j=1;j<6;j++) B(U.conc2,43.6,.06,.08,0,.315,-16+j*5.33,undefined,0);
  for(let i=0;i<22;i++) B(i%2?U.yel:U.trim,.35,.12,1.3,21.75,.33,-15+i*1.43);
  const Y = .3;

  // ---- shop (rear, two storeys) and garage wing ----
  const SH = 12, GH = 8.8;
  B(U.wall,12.5,SH,19.4,-15.3,Y+SH/2,5.3);          // x -21.55..-9.05, z -4.4..15
  B(U.brick,12.8,1.3,19.7,-15.3,Y+.65,5.3);
  B(U.brick,25.6,GH,11.2,-8.75,Y+GH/2,-10);        // x -21.55..4.05, z -15.6..-4.4
  B(U.conc2,25.9,.9,11.5,-8.75,Y+.45,-10);
  const parapet = (x0,x1,z0,z1,y,m,h,cap) => { const w=x1-x0,d=z1-z0,cx=(x0+x1)/2,cz=(z0+z1)/2; [[z0+.2],[z1-.2]].forEach(([z]) => { B(m,w,h,.4,cx,y+h/2,z); B(cap,w+.3,.22,.7,cx,y+h+.1,z); }); [x0+.2,x1-.2].forEach(x => { B(m,.4,h,d-.8,x,y+h/2,cz); B(cap,.7,.22,d-1,x,y+h+.1,cz); }); };
  parapet(-21.55,-9.05,-4.4,15,Y+SH,U.wall,1.1,U.trim);
  parapet(-21.55,4.05,-15.6,-4.4,Y+GH,U.brick,.9,U.trim);
  B(U.roof2,11.7,.12,18.6,-15.3,Y+SH+.06,5.3); B(U.roof,24.8,.12,10.4,-8.75,Y+GH+.06,-10);
  for(let i=1;i<8;i++) B(U.dk,11.6,.05,.07,-15.3,Y+SH+.14,-4+i*2.4,undefined,0);
  for(let i=1;i<12;i++) if(-21.2+i*2.05>-8.9) B(U.roof2,.07,.05,10.2,-21.2+i*2.05,Y+GH+.14,-10,undefined,0);
  // team bands on every outer face
  B(team,12.6,1,.2,-15.3,Y+SH-1,15.08); B(team,.2,1,19.4,-21.63,Y+SH-1,5.3); B(team,25.7,1,.2,-8.75,Y+GH-.9,-15.68); B(team,.2,1,11.2,-21.63,Y+GH-.9,-10); B(team,.2,.9,11.3,4.12,Y+GH-.7,-10);
  [[Y+SH-.4],[Y+SH-1.6]].forEach(([y]) => { B(U.trim,12.8,.18,.36,-15.3,y,15.1); B(U.trim,.36,.18,19.6,-21.65,y,5.3); });
  B(U.trim,25.9,.18,.36,-8.75,Y+GH-1.5,-15.7); B(U.trim,.36,.18,11.4,4.13,Y+GH-1.25,-10);

  // shop front (+X): glass storefront under canopy, sign above
  const F = wall(-9.05,Y,5.3,PI/2);
  for(let i=0;i<5;i++) if(i!==2) win(F,-7.8+i*3.9,2.9,3.3,3.6,3,2,U.trim,U.conc2);
  B(mats.glass,3.4,4.4,.1,0,2.3,.05,F); [-1.75,0,1.75].forEach(x => B(U.dk,.14,4.5,.2,x,2.3,.1,F)); B(U.dk,3.6,.16,.2,0,3.2,.1,F); [-.25,.25].forEach(x => B(U.steel,.06,1.2,.1,x,1.5,.2,F));
  B(team,19.2,.8,.3,0,5.6,.15,F);
  // side (+Z) and rear
  const S = wall(-15.3,Y,15,0), R = wall(-21.55,Y,5.3,-PI/2), R2 = wall(-21.55,Y,-10,-PI/2), N = wall(-8.75,Y,-15.6,PI);
  for(let i=0;i<3;i++) [3.4,8.2].forEach(y => { win(S,-4+i*4,y,2.7,2.7,2,2,U.trim,U.conc2); });
  for(let i=0;i<4;i++) win(R,-7.2+i*4.8,8.2,2.6,2.2,2,2,U.trim,U.conc2);
  B(U.trim,12.7,.25,.3,0,5.9,.12,S); B(U.trim,19.6,.25,.3,0,5.9,.12,R);
  for(let i=0;i<3;i++){ const x=-4+i*4; for(let k=0;k<6;k++){ const a = B(k%2?U.trim:U.red,.52,.1,1.05,x-1.3+k*.52,5.05,.45,S); a.rotation.x=.75; } B(U.steel,3.1,.06,.06,x,4.7,.83,S); }
  const door = (p,x,m) => { B(U.trim,1.5,2.7,.14,x,1.35,.07,p); B(m,1.15,2.4,.14,x,1.22,.12,p); B(U.steel,.1,.25,.12,x+.4,1.2,.22,p); B(U.steel,1.8,.12,.4,x,2.95,.2,p); B(U.glow,.5,.2,.2,x,3.4,.12,p); };
  door(R,-3,U.redD); door(R,6,U.redD); door(R2,0,U.redD);
  [-3.6,3.6].forEach(x => { win(R2,x,4.8,2.4,1.6,3,1,U.trim,U.conc2); for(let i=0;i<8;i++) B(U.steel,2,.08,.12,x,2.2+i*.17,.08,R2,0); });
  for(let i=0;i<6;i++){ win(N,-10.4+i*4.16,4.6,2.8,2.2,4,2,U.trim,U.conc2); B(U.conc2,.6,GH-1.6,.35,-12.45+i*4.16,(GH-1.6)/2,.15,N); } B(U.conc2,.6,GH-1.6,.35,12.5,(GH-1.6)/2,.15,N);
  [-9.6,-2].forEach(x => { B(U.steel,.8,1.3,.4,x,1.6,.2,R); C(U.steel,.06,1,x,2.6,.2,R,6); });
  [[-9.3,R],[9.3,R],[-5.9,S],[5.9,S]].forEach(([x,p]) => { B(U.trim,.2,SH-1.7,.2,x,(SH-1.7)/2,.12,p); B(U.trim,.42,.4,.36,x,SH-1.9,.16,p); });

  // facade texture: siding courses, brick courses, dentils, quoins
  for(let i=0;i<16;i++){ const y=1.7+i*.55; if(Math.abs(y-5.9)>.2){ B(U.conc2,12.3,.05,.06,0,y,.02,S,0); B(U.conc2,19.2,.05,.06,0,y,.02,R,0); } }
  for(let i=0;i<62;i++) B(U.trim,.2,.26,.26,-12.6+i*.413,GH-1.72,.1,N,0); for(let i=0;i<30;i++) B(U.trim,.2,.26,.26,-6+i*.413,SH-1.8,.1,S,0);
  for(let i=0;i<47;i++) B(U.trim,.2,.26,.26,-9.5+i*.413,SH-1.8,.1,R,0);
  let sd=11; const rr=()=>(sd=sd*16807%2147483647)/2147483647; const bm=[U.redB,U.redC];
  for(let i=0;i<150;i++) B(bm[i%2],.62,.2,.06,-12+rr()*24,1.1+Math.floor(rr()*22)*.27,.02,N,0); for(let i=0;i<60;i++) B(bm[i%2],.62,.2,.06,-5+rr()*10,1.1+Math.floor(rr()*22)*.27,.02,R2,0);
  for(let i=0;i<8;i++) [[S,-6.02],[S,6.02],[R,9.45]].forEach(([p,x]) => { if(i!==4) B(U.trim,i%2?.36:.56,.5,.12,x,1.8+i*1.05,.03,p); });
  text('MART',U.red,1.75,0,10.45,.12,F,.24); B(team,19.2,.5,.16,0,SH-.35,.06,F); for(let i=0;i<4;i++) if(i!==1&&i!==2) win(F,-7.8+i*5.2,10.4,3,1.5,3,1,U.trim,null);
  // garage doors (+X)
  const G = wall(4.05,Y,-10,PI/2);
  [-2.65,2.65].forEach((x,i) => { B(U.dk,4.7,5.2,.12,x,2.6,.06,G); for(let k=0;k<6;k++){ B(k===3?mats.glass:U.door,4.3,.72,.14,x,.45+k*.78,.12,G); if(k!==3) for(let q=0;q<4;q++) B(U.trim,.86,.42,.08,x-1.6+q*1.07,.45+k*.78,.19,G); else for(let q=0;q<5;q++) B(U.trim,.1,.72,.1,x-2.1+q*1.05,.45+k*.78,.16,G); }
    [-1,1].forEach(s => { B(U.trim,.3,5.4,.34,x+s*2.35,2.7,.16,G); B(U.yel,.34,1.2,.34,x+s*2.62,.6,.3,G); [.35,.85].forEach(y => B(U.blk,.36,.2,.36,x+s*2.62,y,.3,G)); }); B(U.trim,5,.3,.4,x,5.35,.2,G); text(String(i+1),U.cream,.75,x,5.98,.08,G,.12); });
  text('SERVICE',U.cream,.0001+.8,0,6.95,.1,G,.16);
  [-4.6,0,4.6].forEach(x => { bar(U.dk,.07,[x,6.2,0],[x,6.5,.7],G); C(U.red,.28,.2,x,6.42,.75,G,10,.1); C(U.glow,.13,.1,x,6.28,.75,G,8); });

  // roofs: units, skylights, ladder, vents
  rtu(-17.5,Y+SH+.12,1,3.2,2.2,1.5); rtu(-17.5,Y+SH+.12,6,3.2,2.2,1.5); rtu(-13,Y+SH+.12,11.5,3,2.2,1.4); skylight(-12.6,Y+SH+.12,2,2.4,2.4); skylight(-12.6,Y+SH+.12,6.2,2.4,2.4);
  [[-19.6,11],[-19.6,13],[-11,14],[-18,-2.5]].forEach(([x,z]) => vent(x,Y+SH+.12,z)); B(U.steel,1.1,.7,7,-15.2,Y+SH+.65,4); 
  for(let i=0;i<4;i++) [-12.4,-7.6].forEach(z => skylight(-18+i*4.4,Y+GH+.12,z,2.6,2)); rtu(.6,Y+GH+.12,-8,2.8,2.2,1.4); rtu(.6,Y+GH+.12,-12.2,2.8,2.2,1.4); [[-19,-10],[-10,-10],[-5.5,-10],[-14,-10]].forEach(([x,z],i) => { C(U.steel,.45,.7,x,Y+GH+.45,z,undefined,12); C(U.dk,.62,.22,x,Y+GH+.9,z,undefined,12); C(U.steel,.62,.25,x,Y+GH+1.1,z,undefined,12,.1); });
  const lad = wall(-21.55,Y,-3.2,-PI/2); [-.3,.3].forEach(x => { B(U.yel,.08,SH+1.6,.08,x,(SH+1.6)/2+.3,.35,lad); for(let y=1;y<SH;y+=3.4) B(U.yel,.08,.08,.4,x,y,.17,lad); }); for(let y=.6;y<SH+1.6;y+=.42) B(U.yel,.6,.05,.05,0,y,.35,lad,0);

  // ---- canopy: x -9..21.3, z -3.8..15.7 ----
  const x0=-8.9,x1=21.2,z0=-3.9,z1=15.7,cx=(x0+x1)/2,cz=(z0+z1)/2,w=x1-x0,d=z1-z0, CB=7.2, CT=9;
  B(U.canopy,w-.4,CT-CB-.1,d-.4,cx,(CB+CT)/2,cz);
  const ring = (m,h,out,y) => { [z0,z1].forEach((z,i) => B(m,w+2*out,h,.4,cx,y,z+(i?-.2+out:.2-out),undefined,.02)); B(m,.4,h,d-.8+2*out,x1-.2+out,y,cz,undefined,.02); };
  ring(U.canopy,.5,.0,CT-.05); ring(team,.85,.12,CT-.62); ring(U.amber,.3,.24,CB+.42); ring(U.glow,.22,.14,CB+.14);
  ring(U.trim,.14,.2,CT+.24);
  // panel joints on fascia
  for(let i=1;i<15;i++) [z0-.13,z1+.13].forEach(z => B(U.trim,.07,.85,.06,x0+i*w/15,CT-.62,z,undefined,0));
  for(let i=1;i<10;i++) B(U.trim,.06,.85,.07,x1+.13,CT-.62,z0+i*d/10,undefined,0);
  // canopy deck: standing seams, team stripes, drains, hatch
  B(U.roof,w-1.4,.1,d-1.2,cx-.1,CT-.03,cz);
  for(let i=1;i<25;i++) B(U.canopy,.09,.14,d-1.4,x0+.3+i*(w-1.2)/25,CT+.05,cz,undefined,0);
  [z0+2.2,z1-2.2].forEach(z => { B(team,w-2,.1,1.5,cx-.2,CT+.1,z); [-1,1].forEach(s => B(U.amber,w-2,.09,.22,cx-.2,CT+.1,z+s*1)); });
  [[-5,1.5],[-5,10],[4,1.5],[4,10],[13,1.5],[13,10]].forEach(([x,z]) => { C(U.dk,.35,.16,x,CT+.12,z,undefined,10); C(U.steel,.2,.2,x,CT+.16,z,undefined,8); });
  // big fuel-drop roundel on the canopy roof (readable from above)
  const DX=3.5; C(U.trim,5.5,.35,DX,CT+.2,cz,undefined,40); C(U.red,5.2,.5,DX,CT+.22,cz,undefined,40); C(U.cream,4.5,.62,DX,CT+.22,cz,undefined,40);
  for(let i=0;i<24;i++){ const a=i*PI/12; C(U.glow,.17,.14,DX+Math.cos(a)*4.85,CT+.52,cz+Math.sin(a)*4.85,undefined,8); }
  { const ds = new THREE.Shape(); ds.moveTo(0,3.6); ds.bezierCurveTo(.7,1.9,2.3,.6,2.3,-1); ds.absarc(0,-1,2.3,0,-PI,true); ds.bezierCurveTo(-2.3,.6,-.7,1.9,0,3.6);
    const dg = new THREE.ExtrudeGeometry(ds,{depth:.22,bevelEnabled:false,curveSegments:18}); dg.rotateX(-PI/2); dg.rotateY(PI/2); add(dg,U.red,DX,CT+.5,cz); const hl=B(U.cream,1.5,.1,.42,DX+.9,CT+.74,cz+1.2); hl.rotation.y=.35; }
  // GAS letters along the street edge
  const L = wall(x1-1.1,CT,cz+.2,PI/2); B(U.dk,13.2,.3,.7,0,.2,0,L); text('GAS',U.red,5,0,2.95,0,L,.8,.95,.66); text('GAS',U.glow,4.43,0,2.95,.42,L,.12,.38,3.3/4.43,5.105);
  [-4.9,-3.4,-1,1,3.4,4.9].forEach(x => { bar(U.dk,.12,[x,3,-.35],[x,.05,-2.2],L); B(U.dk,.12,2.8,.12,x,1.6,-.42,L); }); B(U.dk,11.6,.14,.14,0,3,-.45,L);
  // marquee bulbs round the canopy rim, coping joints, rooftop walkways and gas line
  for(let i=0;i<38;i++) [z0+.55,z1-.55].forEach(z => C(U.glow,.13,.2,x0+.9+i*.77,CT+.12,z,undefined,8)); for(let i=0;i<24;i++) C(U.glow,.13,.2,x1-.5,CT+.12,z0+.9+i*.77,undefined,8);
  for(let i=0;i<11;i++){ B(U.conc2,1.1,.08,.95,-20.4+i*2.1,Y+GH+.2,-10); if(i<9) B(U.conc,.95,.08,1.1,-15.1,Y+SH+.2,-3+i*1.05+(i>3?8:0)); }
  B(U.yel,.12,.12,16,-20.6,Y+SH+.55,5.2); for(let i=0;i<8;i++) B(U.dk,.3,.4,.2,-20.6,Y+SH+.3,-2.4+i*2.2); B(U.yel,22,.12,.12,-9.6,Y+GH+.5,-14.7); for(let i=0;i<10;i++) B(U.dk,.2,.38,.3,-20+i*2.3,Y+GH+.28,-14.7);
  // soffit lights
  for(let i=0;i<7;i++) for(let j=0;j<4;j++){ B(U.trim,1.3,.1,1.3,x0+2.5+i*4.2,CB+.02,z0+2.6+j*4.8); B(U.glow,1,.1,1,x0+2.5+i*4.2,CB-.04,z0+2.6+j*4.8); }

  // ---- pump islands ----
  const hoseG = s => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[.42,2.25,.42*s],[.66,1.9,.62*s],[.72,.9,.72*s],[.5,.55,.68*s],[.18,1.05,.6*s],[.1,1.42,.52*s]].map(a => new THREE.Vector3(...a))),14,.05,5), H = {'1':hoseG(1),'-1':hoseG(-1)};
  const pump = (x,z) => { const g = group(x,Y+.3,z); B(U.dk,1.3,.16,.95,0,.08,0,g); B(U.red,1.2,1.15,.8,0,.7,0,g); B(U.cream,1.2,.85,.8,0,1.7,0,g); B(U.red,1.36,.4,.96,0,2.35,0,g); B(U.glow,1.1,.16,.7,0,2.62,0,g);
    [-1,1].forEach(s => { B(U.blk,.6,.42,.08,-.18,1.82,s*.42,g); B(U.lit,.46,.12,.06,-.18,1.9,s*.45,g); B(U.steel,.26,.34,.06,.36,1.8,s*.42,g); [0,1,2].forEach(k => B([U.green,U.yel,U.red][k],.22,.16,.07,-.42+k*.28,1.42,s*.42,g)); B(U.blk,.3,.5,.14,.15,1.2,s*.46,g); add(H[s],U.blk,0,0,0,g); const n = B(U.green,.12,.42,.12,.12,1.45,s*.56,g); n.rotation.x = s*.4; }); };
  [1.2,11.4].forEach(z => [-2.6,7,16.6].forEach(x => { B(U.trim,7,.3,1.9,x,Y+.15,z,undefined,.08); [-1,1].forEach(s => { C(U.yel,.14,1.1,x+s*3.2,Y+.8,z-.6,undefined,8); C(U.yel,.14,1.1,x+s*3.2,Y+.8,z+.6,undefined,8); B(U.yel,.12,.12,1.2,x+s*3.2,Y+1.3,z); B(U.yel,.5,.32,1.92,x+s*3.28,Y+.16,z); });
    pump(x-1.9,z); pump(x+1.9,z); B(U.trim,.75,CB-Y,.75,x,(CB+Y)/2,z); B(team,.86,1.1,.86,x,Y+4.1,z); B(U.amber,.9,.12,.9,x,Y+3.45,z); B(U.amber,.9,.12,.9,x,Y+4.75,z); B(U.dk,.95,.5,.95,x,Y+.5,z); B(U.trim,1.5,.3,1.5,x,CB-.12,z); [-1,1].forEach(s => { B(U.red,.6,.6,.06,x,Y+2.7,z+s*.4); B(U.cream,.36,.36,.06,x,Y+2.7,z+s*.44); }); }));

  // ---- giant gas-pump price sign (front corner) ----
  const P = group(16.6,Y,-11.6); // faces +X; 3.4 deep (x), 6.4 wide (z)
  B(U.conc2,4.6,.7,7.4,0,.35,0,P,.1); B(U.dk,4,.5,6.8,0,.9,0,P); B(U.red,3.4,8.2,6.2,0,5.2,0,P,.25); B(U.trim,3.7,.35,6.5,0,9.35,0,P); B(U.cream,3.2,7.4,5.8,0,13.1,0,P,.2); B(U.red,3.7,1.1,6.6,0,17.2,0,P,.3); B(U.redD,2.6,.6,4.6,0,18,0,P,.15);
  B(team,3.52,1.5,6.32,0,7.9,0,P); [7.05,8.75].forEach(y => B(U.trim,3.6,.18,6.4,0,y,0,P)); 
  // globe
  C(U.steel,.9,.6,0,18.5,0,P,16); const globe = add(CY(2.35,2.35,1.5,28),U.cream,0,20.9,0,P); globe.rotation.z = PI/2; [-.72,.72].forEach(x => { const t = add(new THREE.TorusGeometry(2.35,.2,8,28),U.red,x,20.9,0,P); t.rotation.y = PI/2; });
  const drop = new THREE.Shape(); drop.moveTo(0,1.7); drop.bezierCurveTo(.35,.9,1.15,.2,1.15,-.5); drop.absarc(0,-.5,1.15,0,-PI,true); drop.bezierCurveTo(-1.15,.2,-.35,.9,0,1.7);
  const dropG = new THREE.ExtrudeGeometry(drop,{depth:.14,bevelEnabled:false,curveSegments:14});
  [1,-1].forEach(s => { const g = wall(s*1.7,0,0,s*PI/2,P); add(dropG,U.red,0,20.6,-.97,g); const hl = B(U.cream,.22,.8,.08,-.5,20.15,-.8,g); hl.rotation.z=.25;
    // price display
    B(U.blk,5.1,6.6,.14,0,13.1,-.06,g); [['3.19',U.green],['3.49',U.yel],['3.89',U.amber]].forEach(([t,m],i) => { const y = 15.2-i*2.1; B(m,.95,1.6,.12,-1.85,y,.05,g); text(t,U.lit,1.35,.72,y,.05,g,.12,.2,.41); if(i<2) B(U.trim,4.9,.08,.1,0,y-1.05,.05,g); });
    [-1,1].forEach(q => B(U.trim,.18,6.9,.3,q*2.6,13.1,.0,g)); [-1,1].forEach(q => B(U.trim,5.4,.18,.3,0,13.1+q*3.4,0,g));
    // lower door panel
    B(U.redD,4.8,4.9,.12,0,3.95,.03,g); B(U.red,4.4,4.5,.12,0,3.95,.08,g); text('FUEL',U.cream,1.3,0,4.6,.14,g,.12); for(let i=0;i<5;i++) B(U.redD,3.6,.14,.1,0,2.1+i*.32,.15,g); [-1.9,1.9].forEach(q => [2.1,5.8].forEach(y => { CZ(U.steel,.1,.1,q,y,.16,g,8); }));
    for(let i=0;i<9;i++) B(U.glow,.3,.3,.16,-2.6+i*.65,17.2,.16,g); });
  // holster, nozzle and hose on the canopy side of the pump
  const H2 = wall(0,0,3.1,0,P); B(U.dk,1.7,3.2,.5,-.5,11.6,-.05,H2); B(U.trim,1.9,.2,.7,-.5,13.25,0,H2); B(U.steel,1.1,.9,.7,.9,15.4,0,H2);
  const nz = group(-.5,11.5,.75,H2); nz.rotation.z=.0; B(U.green,.75,2.6,.7,0,.2,0,nz,.12); B(U.green,.6,.7,1.2,0,1.5,.25,nz,.12); { const s = C(U.steel,.17,1.5,0,1.9,1.1,nz,10); s.rotation.x = 1.05; } B(U.blk,.2,1.5,.2,0,.2,.75,nz); B(U.blk,.2,.2,.6,0,-.5,.5,nz); B(U.blk,.2,.2,.6,0,.9,.5,nz); C(U.steel,.32,.4,0,-1.2,0,nz,10); 
  add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[.9,15.4,.3],[1.1,15.2,1.3],[1.25,13,1.9],[1.25,7,2],[1,3.4,1.9],[.35,2.4,1.7],[-.3,3.4,1.4],[-.5,7,1],[-.5,10.3,.75]].map(a => new THREE.Vector3(...a))),48,.27,9),U.blk,0,0,0,H2);
  [6,8.8].forEach(y => B(U.steel,.8,.3,.9,-.5,y,.45,H2)); 
  const H3 = wall(0,0,-3.1,PI,P); for(let i=0;i<8;i++) B(U.redD,2.2,.16,.12,0,2+i*.4,.03,H3); B(U.steel,1.2,1.8,.16,0,11,-.12,H3);
}});
