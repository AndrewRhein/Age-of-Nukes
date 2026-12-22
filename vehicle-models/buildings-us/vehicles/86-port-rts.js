registerVehicle({ id:'port-rts', name:'Naval Yard', nation:'United States', role:'Builds and launches warships', build(K){
  const {THREE, add, box, cyl, extrude, plate, group, paint, M, mats, team} = K;
  const conc=paint(0xbdb6a6), concD=paint(0x8f897c), haze=paint(0x9aa7ae), hazeD=paint(0x74838c), roofM=paint(0x64747e), seam=paint(0x80909a),
    brick=paint(0x8c4a37), brickD=paint(0x6d3829), trim=paint(0xe6e0d0), white=paint(0xf1efe8), org=paint(0xe0561f), orgD=paint(0xa93c14),
    tar=paint(0xa9a69c), door=paint(0x4d5b64), water=M(0x1f6670,{roughness:.35}), wood=paint(0x6b4d33), yel=paint(0xe0a91f), sky=M(0xb9d3da,{roughness:.4});
  const {steel,dark,glass,lamp,rubber}=mats, PI=Math.PI, V=THREE.Vector3, UP=new V(0,1,0);
  const U=new THREE.BoxGeometry(1,1,1);
  const b=(m,w,h,d,x,y,z,p)=>{const o=add(U,m,x,y,z,p); o.scale.set(w,h,d); return o;};
  const beam=(m,p,q,t,par,t2)=>{const A=new V(...p),B=new V(...q),d=B.clone().sub(A),o=add(U,m,(A.x+B.x)/2,(A.y+B.y)/2,(A.z+B.z)/2,par);
    o.scale.set(t,d.length(),t2||t); o.quaternion.setFromUnitVectors(UP,d.normalize()); return o;};
  const rail=(m,p,q,par,n)=>{const L=Math.hypot(q[0]-p[0],q[1]-p[1],q[2]-p[2]); n=n||Math.max(1,Math.round(L/2));
    for(let i=0;i<=n;i++){const k=i/n; b(m,.09,1.1,.09,p[0]+(q[0]-p[0])*k,p[1]+(q[1]-p[1])*k+.55,p[2]+(q[2]-p[2])*k,par);}
    for(const h of [.58,1.1]) beam(m,[p[0],p[1]+h,p[2]],[q[0],q[1]+h,q[2]],.08,par);};
  const Q=1.2, ZC=5.2, R=11, H=12.4, YW=11.2, X0=-19.5, X1=18.4;      // quay level, hall centre/half width/rise/springing, ends

  // ---------- quay with the slip cut into it ----------
  const SW=6.4; // half width of slip channel
  plate([[-21.95,-17.45],[19,-17.45],[19,17.45],[-21.95,17.45],[-21.95,ZC+SW],[13,ZC+SW],[13,ZC-SW],[-21.95,ZC-SW]],0,Q,conc);
  b(water,14,.5,SW*2,-15,.25,ZC);
  extrude([[-12,.02],[13.1,.02],[13.1,Q-.1],[-12,.5]],SW*2,concD,ZC,undefined,0);
  const sl=x=>.5+(x+12)/25.1*(Q-.6);
  for(const s of[-1,1]) beam(steel,[-12,.6,ZC+s*2.6],[13,sl(13)+.12,ZC+s*2.6],.3);
  for(let i=0;i<14;i++) b(wood,.6,.55,8,-11.2+i*1.75,sl(-11.2+i*1.75)+.2,ZC);
  // fenders, ladders, bollards on the water face
  const fend=cyl(.3,.3,1.1,10), bol=cyl(.22,.3,.7,10), bcap=cyl(.36,.36,.16,10);
  [-16,-13.5,-11,-8.5,-6,-3.5,14,16.3].forEach(z=>{ add(fend,rubber,-21.69,.6,z); b(steel,.1,1.1,.5,-21.94,.6,z+.8);
    add(bol,yel,-20.6,Q+.35,z); add(bcap,dark,-20.6,Q+.74,z);});
  b(yel,.35,.06,16.2,-21.7,Q+.02,-9.1); b(yel,.35,.06,5.3,-21.7,Q+.02,14.75);
  for(const s of[-1,1]) b(yel,8,.06,.3,-17.8,Q+.02,ZC+s*(SW+.25));
  // street side: apron with a ramp to the big doors and steps to the office
  const RW=15.8, SZ=-11.4;
  for(const [a,c] of[[-17.5,SZ-1.9],[SZ+1.9,ZC-RW/2],[ZC+RW/2,17.5]]) b(conc,3.02,Q-.02,c-a,20.49,(Q-.02)/2,(a+c)/2);
  extrude([[18.9,.01],[21.98,.01],[21.98,.06],[18.9,Q-.02]],RW,concD,ZC,undefined,0);
  for(const s of[-1,1]) b(yel,3,.06,.25,20.5,Q+.01,ZC+s*(RW/2+.15));
  for(let i=0;i<4;i++) b(conc,.75,Q-.02-i*.3,3.8,19.3+i*.72,(Q-.02-i*.3)/2,SZ);
  for(const s of[-1,1]) rail(steel,[19.2,Q,SZ+s*2],[21.8,Q,SZ+s*2],undefined,3);

  // ---------- hall (local x across, y up, local z = world x) ----------
  const G=group(0,0,ZC); G.rotation.y=PI/2;
  const arc=(r,h,n=28)=>Array.from({length:n+1},(_,i)=>{const t=PI*i/n;return[r*Math.cos(t),YW+h*Math.sin(t)];});
  const band=(ro,ri,y0)=>{const o=arc(R+ro,H+ro),i=arc(R+ri,H+ri).reverse(); return y0==null?[...o,...i]:[[R+ro,y0],...o,[-R-ro,y0],[-R-ri,y0],...i,[R+ri,y0]];};
  const ext=(pts,depth,m,z,bev=0)=>extrude(pts,depth,m,z,G,bev);
  const L=X1-X0, XM=(X0+X1)/2;
  ext(band(0,-.5),L,roofM,XM);                                     // barrel roof
  for(const s of[-1,1]) b(haze,.5,YW-Q,L,s*(R-.25),(YW+Q)/2,XM,G); // side walls
  const nB=10, bw=(L-2)/nB, ribG=[];
  for(let i=1;i<nB*2;i++){ const z=X0+1+i*bw/2; if(i%2) ext(band(.1,-.1),.14,seam,z); else ext(band(.3,-.15),.42,hazeD,z); }
  // inside frames seen through the mouth
  for(let i=0;i<8;i++) ext(band(-.45,-.95,Q),.4,i%2?hazeD:white,X0+2.6+i*4.6);
  // curved roof furniture
  const onArc=(t,off,m,w,h,d,z)=>{const nx=Math.cos(t)*H,ny=Math.sin(t)*R,l=Math.hypot(nx,ny),o=b(m,w,h,d,R*Math.cos(t)+nx/l*off,YW+H*Math.sin(t)+ny/l*off,z,G); o.rotation.z=Math.atan2(ny,nx)-PI/2; return o;};
  for(let i=0;i<nB;i++){ const z=X0+1+(i+.5)*bw;
    for(const t of[.86,PI-.86]) for(const s of[-1,1]){ onArc(t,.09,white,3.5,.26,1.42,z+s*bw/4); onArc(t,.15,sky,3.1,.24,1.05,z+s*bw/4); onArc(t,.2,white,.12,.2,1.05,z+s*bw/4);
      onArc(t,.2,white,3.1,.2,.09,z+s*bw/4); }
    for(const t of[.36,PI-.36]) for(const s of[-1,1]) onArc(t,.08,team,2.9,.22,1.6,z+s*bw/4);
  }
  // ridge monitor with louvres
  const RY=YW+H;
  b(hazeD,4.2,1.9,L-7,0,RY+.55,XM,G); b(roofM,5,.3,L-6.2,0,RY+1.62,XM,G);
  b(team,2.4,.16,L-7.4,0,RY+1.82,XM,G);
  for(let i=0;i<26;i++) for(const s of[-1,1]) b(i%2?glass:seam,.16,.8,.85,s*2.13,RY+.85,X0+4.15+i*1.184,G);
  const vent=cyl(.55,.55,.9,12), vcap=cyl(.2,.85,.4,12);
  for(let i=0;i<5;i++){ add(vent,white,0,RY+2.2,X0+6.4+i*6.6,G); add(vcap,hazeD,0,RY+2.8,X0+6.4+i*6.6,G); }

  for(const t of[.18,.56,1.08,1.24,PI-.18,PI-.56,PI-1.08,PI-1.24]) for(let i=0;i<nB;i++) onArc(t,.05,seam,.1,.2,bw-.5,X0+1+(i+.5)*bw);
  for(const s of[-1,1]) rail(yel,[s*2.35,RY+1.75,X0+3.6],[s*2.35,RY+1.75,X1-3.6],G,16);
  // street-side wall and lower annex-side wall: buttresses, tall windows, team band
  for(let i=0;i<=nB;i++){ const z=X0+1+i*bw; b(conc,1.1,YW-Q-.2,.75,-R-.2,(YW+Q)/2-.1,z,G); b(trim,1.3,.35,1,-R-.2,YW-.1,z,G); b(concD,1.35,1.1,1,-R-.2,Q+.55,z,G); add(cyl(.09,.09,YW-Q,8),steel,-R-.22,(YW+Q)/2,z+.62,G);}
  for(let i=0;i<nB;i++){ const z=X0+1+(i+.5)*bw, X=-R;
    b(team,.24,1.25,bw-.8,X-.06,YW-1,z,G); b(concD,.3,1,bw-.8,X-.08,Q+.5,z,G);
    const w=2.2,h=5.4,y=Q+4.5;
    b(trim,.2,h+.3,w+.3,X-.04,y,z,G); b(glass,.2,h,w,X-.09,y,z,G); b(trim,.4,.22,w+.6,X-.12,y-h/2-.2,z,G); b(trim,.3,.26,w+.5,X-.1,y+h/2+.22,z,G);
    for(let k=1;k<3;k++) b(trim,.1,h,.09,X-.2,y,z-w/2+w*k/3,G);
    for(let k=1;k<6;k++) b(trim,.1,.09,w,X-.2,y-h/2+h*k/6,z,G);
    b(steel,.5,.14,.14,X-.3,YW-2.3,z,G); b(lamp,.4,.16,.5,X-.5,YW-2.4,z,G);
  }
  b(steel,.35,.3,L,-R-.3,YW+.2,XM,G);
  for(let i=0;i<48;i++) b(trim,.3,.3,.28,-R-.18,YW-.22,X0+1.2+i*.75,G);

  // ---------- water mouth: bold portal arch ----------
  ext(band(.95,-.7,Q),1.7,white,X0+.35,.1);
  ext(band(.55,-.1,Q),.3,team,X0-.55);
  ext(band(1.15,.5),.5,hazeD,X0+.5);
  const lampG=cyl(.3,.38,.35,10);
  for(let i=1;i<14;i++){ const t=PI*i/14, m=add(lampG,lamp,(R-.95)*Math.cos(t),YW+(H-.95)*Math.sin(t),X0-.35,G); m.rotation.x=PI/2; }
  // interior galleries, crane girder and floor lamps
  for(const s of[-1,1]) for(const y of[6,10.5]){ b(steel,1.9,.22,L-3,s*(R-1.6),y,XM,G); rail(yel,[s*(R-2.5),y+.1,X0+2],[s*(R-2.5),y+.1,X1-2],G,16);
    for(let i=0;i<8;i++) b(lamp,.2,.25,1.2,s*(R-.6),y-.8,X0+4.8+i*4.2,G); }
  for(const s of[-1,1]) b(hazeD,.7,.8,L-3,s*(R-1.2),12.6,XM,G);
  for(const z of[-13,-10.6]) b(yel,2*R-3,1.3,.6,0,13.6,z,G);
  b(orgD,2.6,1.2,3.4,-2,14.7,-11.8,G); b(steel,.12,4,.12,-2,11.6,-11.8,G); b(yel,.9,1.1,.7,-2,9.4,-11.8,G);

  // ---------- street gable: sliding doors, fan glazing, anchor ----------
  ext([[R-.1,Q],...arc(R-.1,H-.1),[-R+.1,Q]],.6,haze,X1-.5);
  ext(band(.6,-.75,Q),.9,white,X1-.1,.08);
  const F=X1-.2, DW=15, DH=9.9;
  b(trim,DW+1.4,DH+.7,.3,0,Q+DH/2+.35,F+.05,G); b(steel,DW+3.4,.5,.6,0,Q+DH+.6,F+.35,G);
  for(let i=0;i<6;i++){ const w=DW/6,x=-DW/2+w*(i+.5),o=i%2?.12:0; b(door,w-.06,DH,.3,x,Q+DH/2,F+.2+o,G);
    for(let k=0;k<4;k++) b(hazeD,w-.5,.14,.1,x,Q+1+k*2.6,F+.38+o,G);
    for(const s of[-1,1]) b(hazeD,.14,DH-.4,.1,x+s*(w/2-.2),Q+DH/2,F+.38+o,G);
    b(trim,w-.7,1.5,.08,x,Q+7.6,F+.38+o,G); b(glass,w-.95,1.25,.1,x,Q+7.6,F+.41+o,G); b(yel,w-.5,.35,.1,x,Q+.35,F+.38+o,G); }
  for(const s of[-1,1]) { b(yel,.5,2.6,.5,s*(DW/2+.95),Q+1.3,F+.4,G); b(dark,.54,.4,.54,s*(DW/2+.95),Q+1.3,F+.4,G); }
  for(let i=0;i<9;i++) for(const s of[-1,1]) if(i>6) b(hazeD,.12,8.5,.12,s*(8.6+(i-7)*1.0),Q+4.4,F+.13,G);
  b(trim,2*R-1.6,.3,.25,0,Q+DH+1.25,F+.1,G);
  const bolt=cyl(.13,.13,.16,6);
  for(let i=0;i<=30;i++){ const t=PI*i/30, m=add(bolt,hazeD,(R-.05)*Math.cos(t),YW+(H-.05)*Math.sin(t),X1+.4,G); m.rotation.x=PI/2; }
  for(const s of[-1,1]) for(let i=0;i<8;i++) add(bolt,hazeD,s*(R-.05),Q+.8+i*1.15,X1+.4,G).rotation.x=PI/2;
  // fan windows each side of the badge
  for(const s of[-1,1]) for(let i=0;i<3;i++){ const x=s*(5.1+i*1.55), top=YW+(H-1.7)*Math.sqrt(1-Math.pow((Math.abs(x)+.7)/(R-.9),2)), y0=Q+DH+1.8, h=top-y0; if(h<.6)continue;
    b(trim,1.35,h+.24,.2,x,y0+h/2,F+.05,G); b(glass,1.1,h,.2,x,y0+h/2,F+.12,G); for(let k=1;k<h/1.1;k++) b(trim,1.1,.09,.1,x,y0+k*1.1,F+.24,G); }
  const AY=17.9, disc=(r,d,m,z)=>{const o=add(cyl(r,r,d,36),m,0,AY,z,G); o.rotation.x=PI/2;};
  disc(4.1,.4,white,F+.15); disc(3.75,.4,team,F+.25);
  const az=F+.52;
  b(white,.75,4.7,.3,0,AY-.35,az,G); b(white,3,.65,.3,0,AY+1.15,az,G);
  const ring=add(new THREE.TorusGeometry(.62,.2,6,18),white,0,AY+2.5,az,G);
  add(new THREE.TorusGeometry(2.35,.33,6,20,PI*.86),white,0,AY-.35,az,G).rotation.z=PI+PI*.07;
  for(const s of[-1,1]){ const c=add(new THREE.ConeGeometry(.72,1.25,4),white,s*2.45,AY-.55,az,G); c.scale.z=.32; c.rotation.z=-s*.25; }

  // ---------- brick machine shop on the landward shoulder ----------
  const AZ=-11.4, AW=11.2, AH=12, AT=Q+AH, AX0=-18.5, AX1=18.2, AL=AX1-AX0, AXM=(AX0+AX1)/2;
  add(box(AL,AH,AW,.06),brick,AXM,Q+AH/2,AZ);
  b(concD,AL+.3,1,AW+.3,AXM,Q+.5,AZ); b(tar,AL-.4,.2,AW-.4,AXM,AT+.05,AZ);
  const fz=AZ-AW/2;
  b(trim,AL+.7,.45,.5,AXM,AT+.0,fz-.05); b(brickD,AL+.2,1,.45,AXM,AT+.55,fz+.2); b(trim,AL+.5,.2,.7,AXM,AT+1.12,fz+.2);
  for(const [x,s] of[[AX1,1],[AX0,-1]]){ b(trim,.5,.45,AW+.4,x+s*.05,AT,AZ); b(brickD,.45,1,AW-.1,x-s*.2,AT+.55,AZ); b(trim,.7,.2,AW,x-s*.2,AT+1.12,AZ); b(team,.2,.9,AW-.3,x+s*.06,AT-1,AZ); }
  b(team,AL,.9,.2,AXM,AT-1,fz-.06);
  // window unit on a wall: ax 'x' faces +-X, 'z' faces -Z
  const win=(px,py,pz,w,h,ax,s,mv,mh)=>{ const g=group(px,py,pz); g.rotation.y=ax==='x'?(s>0?PI/2:-PI/2):PI;
    b(trim,w+.36,h+.3,.16,0,0,.03,g); b(glass,w,h,.16,0,0,.09,g); b(trim,w+.6,.2,.36,0,-h/2-.2,.12,g); b(trim,w+.5,.3,.24,0,h/2+.24,.08,g);
    for(let k=1;k<mv;k++) b(trim,.08,h,.08,-w/2+w*k/mv,0,.19,g); for(let k=1;k<mh;k++) b(trim,w,.08,.08,0,-h/2+h*k/mh,.19,g); };
  const aB=9, aw=AL/aB;
  for(let i=0;i<=aB;i++){ const x=AX0+Math.min(Math.max(i*aw,.4),AL-.4); b(brickD,.8,AH-.3,.5,x,Q+AH/2,fz-.1); b(trim,1,.3,.6,x,AT-1.7,fz-.12); }
  for(let i=0;i<aB;i++){ const x=AX0+(i+.5)*aw;
    if(i%3===1){ b(trim,3.1,4.2,.2,x,Q+2.1,fz-.04); b(door,2.7,3.9,.2,x,Q+1.95,fz-.1); for(let k=1;k<8;k++) b(hazeD,2.7,.08,.08,x,Q+k*.48,fz-.21); b(steel,3.3,.16,.55,x,Q+4.4,fz-.2);
    } else win(x,Q+2.9,fz,2.4,2.9,'z',-1,4,4);
    win(x,Q+7.3,fz,2.4,3.4,'z',-1,4,5); }
  for(const z of[-14.9,-11.4,-7.9]) for(const y of[2.7,7.3]) for(const s of[1,-1]){
    if(y<3&&z===-11.4){ const X=s>0?AX1:AX0; b(trim,.2,3,2.6,X+s*.04,Q+1.5,z); b(door,.2,2.6,2.1,X+s*.1,Q+1.3,z); b(glass,.1,1,1.6,X+s*.2,Q+1.9,z); b(steel,1,.18,3.2,X+s*.5,Q+3.2,z); b(steel,.1,2.6,.06,X+s*.22,Q+1.3,z); continue; }
    win(s>0?AX1:AX0,Q+y+(y>3?0:.1),z,2.1,y>3?3.3:2.5,'x',s,3,4); }
  // annex roof: units, skylights
  const fan=cyl(.62,.62,.16,14), fan2=cyl(.5,.5,.1,14);
  const unit=(x,z)=>{ b(white,2.6,1.4,1.7,x,AT+.8,z); b(hazeD,2.7,.16,1.8,x,AT+1.5,z); for(const s of[-1,1]){ add(fan,steel,x+s*.65,AT+1.64,z); add(fan2,dark,x+s*.65,AT+1.72,z);} for(let k=0;k<5;k++) b(hazeD,2.3,.07,.08,x,AT+.4+k*.22,z+.87); };
  [[14,-14.6],[14,-9],[-6.5,-14.6],[-6.5,-9],[-15.8,-14.6]].forEach(a=>unit(...a));
  for(const x of[17,-10.5,-13]) for(const z of[-14.4,-9.2]){ b(white,1.7,.6,2.6,x,AT+.4,z); b(sky,1.4,.2,2.3,x,AT+.72,z); b(white,.1,.24,2.3,x,AT+.74,z);}
  // roof pipe runs
  for(const [x,l] of[[-10.6,9],[14.4,6]]) for(const u of[0,.45]){ b(hazeD,l,.24,.24,x,AT+.55,-11.4+u); for(let k=0;k<4;k++) b(steel,.12,.5,.5,x-l/2+.5+k*(l-1)/3,AT+.3,-11.4+u); }
  for(let i=0;i<22;i++) b(trim,.35,.3,.3,AX0+1+i*1.68,AT-.35,fz-.08);
  // roof access hut
  b(brick,2.8,2.6,2.6,-16.2,AT+1.4,-8.6); b(roofM,3.2,.25,3,-16.2,AT+2.8,-8.6); b(door,.1,2.1,1,-14.76,AT+1.2,-8.6);

  // ---------- giant hammerhead crane ----------
  const CX=5, CZ=-11, B=4.6, T=2.7, TY=30;
  for(const sx of[-1,1]) { b(concD,1.6,AH+.6,.8,CX+sx*(B-.2),Q+AH/2+.3,fz-.04);
    for(const sz of[-1,1]) b(conc,2,1,2,CX+sx*B,AT+.6,CZ+sz*B); }
  const lv=[AT+1,AT+6,AT+10.3,AT+13.7,TY], hw=y=>B+(T-B)*(y-AT-1)/(TY-AT-1);
  const cor=[[1,1],[1,-1],[-1,-1],[-1,1]];
  cor.forEach(([a,c],i)=>{ const [a2,c2]=cor[(i+1)%4];
    beam(org,[CX+a*B,AT+.8,CZ+c*B],[CX+a*T,TY,CZ+c*T],.85);
    for(let k=0;k<4;k++){ const p=hw(lv[k]),q=hw(lv[k+1]); const A=[CX+a*p,lv[k],CZ+c*p],Bb=[CX+a2*p,lv[k],CZ+c2*p],C=[CX+a*q,lv[k+1],CZ+c*q],D=[CX+a2*q,lv[k+1],CZ+c2*q];
      beam(org,A,D,.36); beam(org,Bb,C,.36); beam(org,C,D,.5); if(k) { const m=[(A[0]+Bb[0]+C[0]+D[0])/4,(lv[k]+lv[k+1])/2,(A[2]+Bb[2]+C[2]+D[2])/4]; b(orgD,.8,.8,.8,...m);} } });
  for(let k=1;k<4;k++){ const y=lv[k],q=hw(y)+.5; b(steel,q*2,.14,q*2,CX,y+.3,CZ); cor.forEach(([a,c],i)=>{const [a2,c2]=cor[(i+1)%4]; rail(yel,[CX+a*q,y+.36,CZ+c*q],[CX+a2*q,y+.36,CZ+c2*q],undefined,4);}); }
  for(const s of[-1,1]) b(steel,.1,TY-AT,.1,CX+s*.35,(TY+AT)/2,CZ); for(let i=0;i<34;i++) b(steel,.7,.07,.07,CX,AT+.5+i*.47,CZ);
  b(orgD,6.6,.7,6.6,CX,TY+.2,CZ); add(cyl(3.5,3.5,.5,28),steel,CX,TY+.75,CZ); add(cyl(3.1,3.1,1,28),org,CX,TY+1.4,CZ);
  for(let i=0;i<20;i++){ const a=i/20*PI*2; b(dark,.25,.5,.25,CX+3.45*Math.cos(a),TY+.8,CZ+3.45*Math.sin(a)); }
  cor.forEach(([a,c],i)=>{const [a2,c2]=cor[(i+1)%4]; rail(yel,[CX+a*3.2,TY+.5,CZ+c*3.2],[CX+a2*3.2,TY+.5,CZ+c2*3.2],undefined,4);});
  const J=group(CX,TY+1.9,CZ); J.rotation.y=PI+.36;
  const x0=-11, x1=27.7, W=1.55, top=x=>x<4?4.6:4.6-(x-4)/24.5*2.5, n=18, st=(x1-x0)/n;
  for(const s of[-1,1]){ const z=s*W;
    beam(org,[x0,.3,z],[x1,.3,z],.62,J); beam(org,[x0,4.6,z],[4,4.6,z],.6,J); beam(org,[4,4.6,z],[x1,top(x1),z],.6,J);
    for(let i=0;i<=n;i++){ const x=x0+i*st; b(org,.34,top(x)-.3,.34,x,(top(x)+.3)/2,z,J); if(i<n) beam(org,i%2?[x,.3,z]:[x,top(x),z],i%2?[x+st,top(x+st),z]:[x+st,.3,z],.3,J); }
    // walkway outside the truss
    b(steel,x1-x0-6,.1,.8,(x0+x1)/2+3,.35,s*(W+.7),J); rail(yel,[x0+6,.4,s*(W+1.05)],[x1,.4,s*(W+1.05)],J,18);
    b(team,8.6,2.1,.14,9.2,2.35,s*(W+.36),J); b(white,8.6,.2,.16,9.2,3.5,s*(W+.36),J); b(white,8.6,.2,.16,9.2,1.2,s*(W+.36),J);
  }
  for(let i=0;i<=n;i++){ const x=x0+i*st; b(orgD,.26,.26,2*W,x,.3,0,J); b(orgD,.26,.26,2*W,x,top(x),0,J); if(i<n) beam(orgD,[x,top(x),i%2?-W:W],[x+st,top(x+st),i%2?W:-W],.2,J); }
  // machinery house on the short arm, counterweight below
  b(white,6.8,4.2,4.2,-7.6,2.7,0,J); b(team,7.4,.35,4.7,-7.6,4.95,0,J); b(team,6.9,.9,4.3,-7.6,3.9,0,J);
  for(const s of[-1,1]) for(let i=0;i<4;i++){ b(trim,1.2,1.2,.1,-9.9+i*1.55,2.3,s*2.13,J); b(glass,1,1,.12,-9.9+i*1.55,2.3,s*2.16,J); }
  for(let i=0;i<4;i++) b(i%2?concD:conc,1.4,2.6,3.6,-10+i*1.42,-1.1,0,J);
  b(hazeD,1.6,.8,1.6,-9,5.4,0,J); b(hazeD,1.6,.8,1.6,-6.2,5.4,0,J); add(fan,dark,-9,5.86,0,J); add(fan,dark,-6.2,5.86,0,J);
  // cab, trolley, hook
  b(white,2.6,2.2,2,4.8,-1.05,W+.3,J); b(glass,.12,1.1,1.7,6.12,-.85,W+.3,J); b(glass,2.2,1.1,.12,4.8,-.85,W+1.32,J); b(orgD,2.8,.2,2.2,4.8,.1,W+.3,J);
  const TX=19.5; b(yel,3.4,.8,3.9,TX,-.35,0,J); for(const s of[-1,1]) for(const u of[-1,1]) { b(steel,.09,5.2,.09,TX+s*.7,-3.3,u*.4,J); const w=add(cyl(.38,.38,.3,12),dark,TX+s*1.2,-.1,u*1.6,J); w.rotation.x=PI/2; }
  b(yel,2.2,1.3,1.3,TX,-6.2,0,J); b(dark,2.24,.3,1.34,TX,-6.2,0,J); b(steel,.4,.6,.4,TX,-7,0,J); add(new THREE.TorusGeometry(.6,.2,6,14,PI*1.5),steel,TX,-7.8,0,J).rotation.z=PI;
  for(const x of[x1,x0]) { b(steel,.14,1.3,.14,x,top(x)+.7,0,J); b(mats.red,.4,.4,.4,x,top(x)+1.45,0,J); }
  b(lamp,1,.4,.6,13,-.1,W,J); b(lamp,1,.4,.6,25,-.1,W,J);
}});
