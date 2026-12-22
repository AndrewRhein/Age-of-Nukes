registerVehicle({ id:'shipyard-rts', name:'Advanced Shipyard', nation:'United States', role:'Builds capital ships in a gantry-served dry dock', build(K){
  const {THREE, add, box, cyl, extrude, plate, group, paint, M, mats, team} = K;
  const conc=paint(0xc4beb0), concL=paint(0xd8d2c4), concD=paint(0x8d887c), floorM=paint(0x6f6d66), white=paint(0xf4f3ee), clad=paint(0xc9d2d6), cladD=paint(0x9fabb2),
    roofM=paint(0x55646e), seam=paint(0x6d7d87), door=paint(0xe6e4dc), red=paint(0xb23a22), redD=paint(0x8a2a18), yel=paint(0xe8b320), wood=paint(0x7a5836),
    water=M(0x1f6670,{roughness:.35}), sky=M(0xcfe6ec,{roughness:.4});
  const {steel,dark,glass,lamp,rubber}=mats, PI=Math.PI, V=THREE.Vector3, UP=new V(0,1,0), U=new THREE.BoxGeometry(1,1,1);
  const b=(m,w,h,d,x,y,z,p)=>{const o=add(U,m,x,y,z,p); o.scale.set(w,h,d); return o;};
  const beam=(m,p,q,t,par,t2)=>{const A=new V(...p),B=new V(...q),d=B.clone().sub(A),o=add(U,m,(A.x+B.x)/2,(A.y+B.y)/2,(A.z+B.z)/2,par);
    o.scale.set(t,d.length(),t2||t); o.quaternion.setFromUnitVectors(UP,d.normalize()); return o;};
  const rail=(m,p,q,par,n)=>{const L=Math.hypot(q[0]-p[0],q[1]-p[1],q[2]-p[2]); n=n||Math.max(1,Math.round(L/2));
    for(let i=0;i<=n;i++){const k=i/n; b(m,.09,1.1,.09,p[0]+(q[0]-p[0])*k,p[1]+(q[1]-p[1])*k+.55,p[2]+(q[2]-p[2])*k,par);}
    for(const h of [.58,1.1]) beam(m,[p[0],p[1]+h,p[2]],[q[0],q[1]+h,q[2]],.08,par);};
  const ship=(par,s,x,y,z,d)=>{ // plain ship silhouette, white, in the parent's x/y plane
    const g=group(x,y,z,par); g.scale.set(s,s,1);
    extrude([[-4.6,.3],[-3.9,-1.5],[3.2,-1.5],[5,.6],[3.6,.3]],d,white,0,g,0);
    extrude([[-2.8,.25],[-2.8,1.5],[-1.6,1.5],[-1.6,2.5],[.5,2.5],[.9,1.5],[2,1.5],[2.3,.25]],d,white,0,g,0);
    b(white,.3,1.5,d,-.9,3.1,0,g); b(white,1.3,.3,d,-.9,3.85,0,g); b(white,.75,1,d,1.45,1.9,0,g); b(white,1.2,.35,d,-3.5,.75,0,g); };

  // ---------- pad and stepped dry dock ----------
  const DZ=7.4, DW=12.4, DX1=22.6, DY=6.5, XW=-24.95;
  b(conc,49.9,.3,14.95,0,.15,-12.475); b(conc,2.4,.29,25,23.75,.145,7.45);
  const lev=[[.02,.5,0,0],[.5,2,5.4,13],[2,3.5,6.6,14.2],[3.5,5,7.8,15.4],[5,DY,9,16.6]];
  const GX=-21.6; // gate
  b(floorM,DX1-GX,.48,2*DW-.2,(DX1+GX)/2,.26,DZ);
  lev.slice(1).forEach(([y0,y1,h,xe],k)=>{ const m=k%2?conc:concL;
    for(const s of[-1,1]){ b(m,DX1-XW,y1-y0,DW-h,(DX1+XW)/2,(y0+y1)/2,DZ+s*(DW+h)/2);
      b(k===3?yel:concD,xe-GX,.07,.28,(xe+GX)/2,y1+.02,DZ+s*(h+.16)); }
    b(m,DX1-xe,y1-y0,2*h,(DX1+xe)/2,(y0+y1)/2,DZ); b(k===3?yel:concD,.28,.07,2*h,xe+.16,y1+.02,DZ); });
  for(const s of[-1,1]) b(conc,DX1-XW,.5,DW-5.4,(DX1+XW)/2,.25,DZ+s*(DW+5.4)/2);
  b(water,3.6,.45,10.9,-23.1,.24,DZ);
  // vertical joints on the steps, keel blocks, drains, floor lights
  for(let i=0;i<9;i++) for(const s of[-1,1]) lev.slice(1).forEach(([y0,y1,h])=>b(concD,.12,y1-y0-.1,.1,-18+i*4,(y0+y1)/2-.02,DZ+s*(h-.02)));
  for(let i=0;i<17;i++){ const x=-19.4+i*1.95; b(concL,1.5,.8,2,x,.9,DZ); b(wood,1.4,.25,1.9,x,1.42,DZ); if(i%2) for(const u of[-3.3,3.3]){ b(concD,1.1,.7,1.2,x,.85,DZ+u); b(wood,1,.2,1.1,x,1.3,DZ+u);} }
  for(const u of[-4.7,4.7]) b(dark,32,.06,.5,-4,.52,DZ+u);
  // dock stairs down the altars at the head and mid length
  for(const s of[-1,1]) for(const x0 of[-14.1,9.9]) lev.slice(1).forEach(([y0,y1,h])=>{ for(let k=0;k<3;k++) b(concL,1.7,1.5-(k+1)*.38,.3,x0,y0+(1.5-(k+1)*.38)/2,DZ+s*(h-.15-k*.3)); for(const u of[-.95,.95]) beam(yel,[x0+u,y0+.9,DZ+s*(h-.9)],[x0+u,y1+.9,DZ+s*(h+.1)],.09); for(const u of[-.95,.95]) for(const [y,q] of[[y0,-.9],[y1,.1]]) b(yel,.09,.95,.09,x0+u,y+.45,DZ+s*(h+q)); });
  for(let i=0;i<9;i++) for(const s of[-1,1]) for(const k of[1,2,3]) b(lamp,.7,.22,.12,-16+i*4,lev[k+1][1]-.35,DZ+s*(lev[k+1][2]-.02));
  for(let i=0;i<19;i++) for(const s of[-1,1]) b(rubber,.45,1.1,.2,-19.5+i*1.95,DY-.75,DZ+s*(9-.08));
  for(let i=0;i<17;i++) b(concD,.1,.06,10.4,-18.4+i*1.95,.52,DZ);
  for(const s of[-1,1]) for(let k=0;k<4;k++){ const h=[6,7.2,8.4,10.8][k]; b(rubber,.3,.95,.5,XW+.1,.8+k*1.5,DZ+s*(h+.6)); }
  // gate: ribbed steel caisson
  const gz=2*9-.1;
  b(red,1.5,6.6,10.7,GX,3.4,DZ); b(red,1.5,4.9,13.1,GX,4.3,DZ); b(red,1.5,3.4,15.5,GX,5.1,DZ); b(red,1.5,2,gz,GX,5.95,DZ);
  b(redD,2.6,.35,gz+.6,GX,7.05,DZ); rail(white,[GX-1.2,7.2,DZ-9],[GX-1.2,7.2,DZ+9]); rail(white,[GX+1.2,7.2,DZ-9],[GX+1.2,7.2,DZ+9]);
  for(let i=0;i<11;i++){ const z=-8.2+i*1.64, a=Math.abs(z), y0=a>7.7?5:a>6.5?3.5:a>5.3?2:.5; for(const s of[-1,1]) b(redD,.35,6.8-y0,.22,GX+s*.85,(6.8+y0)/2,DZ+z); }
  for(const s of[-1,1]){ b(redD,.3,.3,17.8,GX+s*.88,5.4,DZ); b(redD,.3,.3,13,GX+s*.88,3.7,DZ); b(redD,.3,.3,10.6,GX+s*.88,2.2,DZ); b(white,.2,.9,9,GX+s*1.0,6.3,DZ); }
  // deck: rails for the crane, bollards, guard rails, capstans
  const RZ=10.7;
  for(const s of[-1,1]){ const z=DZ+s*RZ; b(concD,DX1-XW-1,.06,1.3,(DX1+XW)/2,DY+.03,z); for(const u of[-.35,.35]) b(steel,DX1-XW-1.4,.16,.14,(DX1+XW)/2,DY+.12,z+u);
    b(red,.8,1.3,1.2,DX1-.9,DY+.65,z); b(red,.8,1.3,1.2,XW+.9,DY+.65,z);
    rail(yel,[GX+1.6,DY,DZ+s*9.35],[16.2,DY,DZ+s*9.35],undefined,18); }
  rail(yel,[XW+.2,DY,DZ+DW-.15],[DX1-.15,DY,DZ+DW-.15],undefined,22); rail(yel,[16.9,DY,DZ-9.2],[16.9,DY,DZ+9.2],undefined,9);
  const bol=cyl(.24,.32,.7,10), bcap=cyl(.4,.4,.16,10);
  for(let i=0;i<8;i++) for(const s of[-1,1]) { const x=-22+i*5.4, z=DZ+s*9.8; add(bol,dark,x,DY+.35,z); add(bcap,yel,x,DY+.75,z); }
  // outer dock wall, long side and street side: piers, team band, lamps, doors
  const zo=DZ+DW, pier=box(1,DY-.5,.5,.08);
  for(let i=0;i<12;i++) add(pier,concL,XW+.9+i*4.16,(DY-.5)/2,zo-.07);
  b(team,DX1-XW,1.3,.16,(DX1+XW)/2,DY-1.2,zo+.02); b(concL,DX1-XW,.35,.4,(DX1+XW)/2,DY-.2,zo-.0);
  b(concD,DX1-XW,.7,.24,(DX1+XW)/2,.35,zo+.0);
  for(let i=0;i<11;i++){ const x=XW+.9+(i+.5)*4.16; b(steel,.3,.3,.25,x,DY-2.3,zo+.06); b(lamp,.6,.2,.2,x,DY-2.45,zo+.07);
    if(i%4===2){ b(cladD,1.5,2.5,.14,x,1.55,zo+.03); b(steel,1.2,2.2,.14,x,1.4,zo+.07); b(yel,.1,.4,.08,x+.4,1.4,zo+.15); }
    else for(let k=0;k<4;k++) b(k%2?concD:steel,2.2,.16,.12,x,1.6+k*.42,zo+.04); }
  const xo=DX1;
  b(team,.2,1.3,2*DW-.1,xo+.06,DY-1.2,DZ); b(concL,.5,.35,2*DW,xo,DY-.2,DZ);
  for(let i=0;i<7;i++) add(box(.5,DY-.4,1,.08),concL,xo+.1,(DY-.4)/2+.2,DZ-11.6+i*3.86);
  for(const z of[-2,1.9]){ b(cladD,.2,3.4,2.5,xo+.06,1.9,z); for(let k=0;k<6;k++) b(steel,.16,.42,2.2,xo+.14,.65+k*.48,z); b(lamp,.3,.2,.8,xo+.2,3.9,z); }
  for(let i=0;i<20;i++) b(concL,1.7,(i+1)*.31,.52,xo+1.2,.29+(i+1)*.155,18.9-i*.5);
  rail(yel,[xo+2,.6,18.9],[xo+2,6.5,9.4],undefined,9); b(concL,1.7,DY-.3,1.6,xo+1.2,(DY+.3)/2,8.6); rail(yel,[xo+2,DY,9.3],[xo+2,DY,7.9],undefined,1); rail(yel,[xo+.4,DY,7.85],[xo+2,DY,7.85],undefined,1);
  rail(yel,[xo-.2,DY,-4.6],[xo-.2,DY,7.8],undefined,7); rail(yel,[xo-.2,DY,9.4],[xo-.2,DY,19.6],undefined,6);
  // dock control room on the head of the dock
  const cz=13.4, cx=19.8;
  b(white,4,1.2,6.4,cx,DY+.6,cz); b(glass,3.7,1.9,6.1,cx,DY+2.1,cz); b(team,4.5,.4,6.9,cx,DY+3.2,cz); b(white,4.2,.35,6.6,cx,DY+3.5,cz);
  for(const s of[-1,1]) { for(let i=0;i<6;i++) b(white,.12,1.9,.12,cx+s*1.88,DY+2.1,cz-3.05+i*1.22); for(let i=0;i<4;i++) b(white,.12,1.9,.12,cx-1.8+i*1.2,DY+2.1,cz+s*3.08); }
  b(cladD,1.4,.8,1.4,cx,DY+4,cz-1.4); b(steel,.12,2.6,.12,cx+1,DY+4.9,cz+2); b(steel,.08,.08,1.4,cx+1,DY+5.7,cz+2);

  // ---------- white assembly hall ----------
  const HX0=-23.6, HX1=22.9, HZ0=-19.3, HZ1=-5.4, HL=HX1-HX0, HM=(HX0+HX1)/2, HW=HZ1-HZ0, HC=(HZ0+HZ1)/2, YL=21.6, YH=27, B0=.3;
  const S=group(HM,0,0); S.rotation.y=PI/2; // local x = -z, local z = x
  const prof=[[-HZ1,B0],[-HZ0,B0],[-HZ0,YH],[-HZ1,YL]];
  extrude(prof,HL,clad,0,S,0);
  // roof slab with thick white edge
  const ph=Math.atan2(YH-YL,HW), RL=Math.hypot(HW,YH-YL)+.5, RF=group(HM,(YH+YL)/2+.3,HC); RF.rotation.x=ph;
  b(white,HL+1.3,.8,RL,0,.05,0,RF); b(roofM,HL-.2,.3,RL-1.3,0,.42,0,RF);
  for(let i=0;i<46;i++) b(seam,.12,.14,RL-1.4,-HL/2+.75+i*1.0,.6,0,RF);
  // roof: team field with the ship mark, skylight strips, fans, ridge walkway
  b(team,15.5,.24,9.4,13.2,.64,.3,RF); const mk=group(13.2,.8,1.1,RF); mk.rotation.x=-PI/2; ship(mk,1.32,0,0,0,.2);
  for(let i=0;i<6;i++) { const x=-20.6+i*4.6; b(white,2.9,.36,8.6,x,.66,.6,RF); for(let k=0;k<5;k++) b(sky,2.5,.3,1.5,x,.76,-2.7+k*1.65,RF); }
  const vent=cyl(.6,.6,.9,12), vcap=cyl(.3,.95,.45,12);
  for(let i=0;i<9;i++){ const g=group(-20.5+i*5.1,.55,-5.9,RF); g.rotation.x=-ph; add(vent,white,0,.4,0,g); add(vcap,cladD,0,1,0,g); }
  for(const s of[-1,1]) b(steel,HL,.35,.4,0,-.25,s*(RL/2+.12),RF);
  rail(yel,[-HL/2+.4,.55,-RL/2+1],[HL/2-.4,.55,-RL/2+1],RF,24);
  for(const u of[-3.6,3.4]) { b(cladD,1.3,.9,1.6,u,1,5,RF); b(dark,.9,.12,1.2,u,1.5,5,RF); }
  const clip=cyl(.1,.1,.2,6); for(let i=0;i<46;i++) for(const z of[-6.9,6.9]) add(clip,white,-HL/2+.75+i,.68,z,RF);
  for(let i=0;i<=10;i++) b(steel,.2,YL-DY-.6,.2,HX0+.35+i*(HL-.7)/10,(YL+DY)/2,HZ1+.2);
  // walls: ribs, high translucent band, team band, tall glazing on the back
  for(let i=0;i<=46;i++){ const x=HX0+.25+i*(HL-.5)/46; b(cladD,.12,YH-.7,.14,x,YH/2,HZ0-.02); b(cladD,.12,YL-DY-.3,.14,x,(YL+DY)/2,HZ1+.02); }
  b(team,HL+.1,1.7,.24,HM,YL-1.3,HZ1+.03); b(team,HL+.1,1.7,.24,HM,YH-1.9,HZ0-.03);
  b(concD,HL+.1,1.3,.3,HM,.95,HZ0-.03); b(white,HL,.4,.4,HM,DY+.3,HZ1+.06);
  for(let i=0;i<10;i++){ const x=HX0+HL*(i+.5)/10;
    b(white,3.5,5.4,.24,x,15.6,HZ1+.04); b(sky,3.1,5,.24,x,15.6,HZ1+.1); for(let k=1;k<3;k++) b(white,.1,5,.1,x-1.55+k*3.1/3,15.6,HZ1+.24); for(let k=1;k<4;k++) b(white,3.1,.1,.1,x,13.1+k*1.25,HZ1+.24);
    b(white,2.9,15.3,.24,x,13.4,HZ0-.04); b(glass,2.5,14.9,.24,x,13.4,HZ0-.1); for(let k=1;k<9;k++) b(white,2.5,.12,.12,x,5.95+k*1.66,HZ0-.24); b(white,.12,14.9,.12,x,13.4,HZ0-.24);
    b(white,3.5,.22,.5,x,5.75,HZ0-.18); b(white,3.9,.22,.5,x,12.75,HZ1+.2); b(steel,.2,YH-2.6,.2,x+1.86,(YH-2.6)/2+.3,HZ0-.14);
    for(let k=0;k<3;k++) b(cladD,2.2,.16,.2,x,22+k*.4,HZ0-.08);
    if(i%3===1){ b(white,3.6,4.1,.2,x,2.3,HZ0-.14); for(let k=0;k<7;k++) b(door,3.2,.5,.2,x,.62+k*.54,HZ0-.22); b(steel,3.9,.18,.5,x,4.5,HZ0-.22);}
    else { b(white,1.4,2.6,.2,x,1.6,HZ0-.14); b(steel,1.1,2.3,.2,x,1.45,HZ0-.2); b(lamp,.6,.2,.3,x,3.2,HZ0-.2); } }
  for(let i=0;i<=10;i++) b(white,.6,YH-1,.45,HX0+.32+i*(HL-.64)/10,YH/2,HZ0-.08);
  // gable ends: mega doors with stacked fabric panels, badge above
  for(const s of[1,-1]){ const X=s>0?HX1:HX0, W=10.4, HH=15.2, g=group(X,0,HC); g.rotation.y=s*PI/2; // local x across, z out
    b(white,W+1.6,HH+.9,.3,0,B0+HH/2+.4,.02,g); b(steel,W,HH,.3,0,B0+HH/2,.08,g);
    for(let k=0;k<12;k++) for(let j=0;j<3;j++) b(k===8?team:(k%2?door:white),W/3-.16,HH/12-.12,.24,(j-1)*W/3,B0+HH*(k+.5)/12,.2,g);
    for(let j=0;j<=3;j++) b(cladD,.28,HH,.4,-W/2+j*W/3,B0+HH/2,.2,g);
    for(let i=0;i<14;i++) { const x=-6.7+i*1.03, h=(s*x+HW/2)/HW*(YH-YL)+YL; if(Math.abs(x)>6) b(cladD,.12,h-.6,.12,x,h/2,.03,g); }
    b(team,11.6,5.2,.3,s*.2,19.35,.04,g); ship(g,.92,s*.1,18.7,.26,.24);
    for(const u of[-1,1]){ b(white,.7,(u*s>0?YH:YL)-.6,.5,u*(HW/2-.3),((u*s>0?YH:YL)-.0)/2,.04,g); b(yel,.4,1.6,.4,u*(W/2+.55),1.1,.3,g); b(lamp,.9,.35,.5,u*3.4,16.5,.35,g); }
  }

  // ---------- colossal goliath gantry ----------
  const CX=-3.5, GY=33.2, GH=5, GZ0=-8.6, GZ1=19.75, GL=GZ1-GZ0, GM=(GZ0+GZ1)/2, GW=3.1;
  for(const s of[-1,1]){ const z=DZ+s*RZ, t=1.7;
    // sill beam on wheeled bogies
    add(box(17,1.5,2,.1),white,CX,DY+2,z); b(team,17.1,.5,2.1,CX,DY+2.15,z);
    for(let i=0;i<6;i++){ const x=CX-7.4+i*2.96; b(yel,2.1,.75,1.5,x,DY+1,z); for(const u of[-.55,.55]) add(cyl(.46,.46,.5,14),dark,x+u,DY+.62,z).rotation.x=PI/2; }
    // A-frame legs
    for(const u of[-1,1]){ const P=[CX+u*7,DY+2.6,z], T=[CX+u*GW,GY+.3,z]; beam(white,P,T,t,undefined,1.6);
      for(const k of[.16,.32,.48,.64,.8]) { const x=P[0]+(T[0]-P[0])*k,y=P[1]+(T[1]-P[1])*k; b(cladD,t+.35,.22,1.75,x,y,z); }
      const k0=.86,k1=.97,F=k=>[P[0]+(T[0]-P[0])*k,P[1]+(T[1]-P[1])*k,z]; beam(team,F(k0-.03),F(k1),t+.16,undefined,1.74); }
    add(box(9.6,1.3,1.3,.1),white,CX,DY+14,z); b(cladD,9.7,.25,1.4,CX,DY+14,z);
    beam(white,[CX-4.6,DY+14.4,z],[CX+GW-.2,GY+.2,z],.6); beam(white,[CX+4.6,DY+14.4,z],[CX-GW+.2,GY+.2,z],.6);
    // zigzag stair on the leg
    for(let i=0;i<6;i++){ const y=DY+3+i*3.9, a=i%2?1:-1, zz=z+s*.0; b(cladD,1.7,.14,1.3,CX+a*1.9,y,zz); beam(cladD,[CX+a*1.7,y,zz],[CX-a*1.7,y+3.9,zz],.14,undefined,.9); beam(yel,[CX+a*1.7,y+1,zz+.45],[CX-a*1.7,y+4.9,zz+.45],.08); beam(yel,[CX+a*1.7,y+1,zz-.45],[CX-a*1.7,y+4.9,zz-.45],.08); for(const q of[-.45,.45]) b(yel,.08,1.1,.08,CX+a*1.7,y+.5,zz+q);}
    for(const u of[-1,1]) b(steel,.18,GY-DY-2.5,.18,CX+u*2.4,(GY+DY+2.5)/2,z);
  }
  for(const u of[-1,1]){ const x=CX+u*GW, o=x+u*.95;
    add(box(1.9,GH,GL,.12),white,x,GY+GH/2,GM);
    b(team,.16,2.5,GL-1.6,o+u*.03,GY+2.7,GM); b(red,.2,.35,GL,o+u*.02,GY+.45,GM);
    for(let i=0;i<=14;i++) b(cladD,.12,1,.14,o+u*.03,GY+4.5,GZ0+.7+i*(GL-1.4)/14);
    for(let i=0;i<=7;i++) b(white,.16,2.6,.35,o+u*.1,GY+2.7,GZ0+.9+i*(GL-1.8)/7);
    b(steel,.18,.2,GL-.6,x-u*.4,GY+GH+.1,GM); b(steel,.9,.1,GL,x+u*1.35,GY+GH-.6,GM); rail(yel,[x+u*1.75,GY+GH-.55,GZ0+.05],[x+u*1.75,GY+GH-.55,GZ1-.05],undefined,16);
    for(let i=0;i<15;i++) b(steel,.9,.14,.14,x+u*1.3,GY+GH-.72,GZ0+.4+i*(GL-.8)/14);
  }
  for(const u of[-1,1]) { b(cladD,2.2,.25,GL,CX+u*GW,GY+.02,GM); for(let i=0;i<22;i++) b(cladD,.14,GH-.5,.16,CX+u*(GW-.97),GY+GH/2,GZ0+.8+i*(GL-1.6)/21); }
  for(const z of[GZ0+.6,GZ1-.6]){ b(white,2*GW-1.8,GH-1.4,1.2,CX,GY+GH/2,z); b(team,2*GW-1.8,1.6,1.3,CX,GY+GH/2+.3,z); }
  // two trolleys with machinery houses, cables and a lifting beam over the dock
  const TT=GY+GH+.2; const fan=cyl(.5,.5,.14,12);
  for(const [z,w] of[[2.4,4.6],[12.4,4.6]]){ b(yel,8.4,.7,w,CX,TT+.4,z); for(const u of[-1,1]) for(const v of[-1,1]) add(cyl(.35,.35,.3,12),dark,CX+u*(GW-.4),TT+.18,z+v*(w/2+.1)).rotation.z=PI/2;
    b(white,5.4,2.4,w-1,CX,TT+1.9,z); b(team,5.8,.3,w-.6,CX,TT+3.2,z); for(const u of[-1,1]) { b(glass,.12,.9,w-2,CX+u*2.72,TT+2.1,z); add(fan,dark,CX+u*1.4,TT+3.4,z); }
    for(const u of[-1.2,1.2]) for(const v of[-.7,.7]) b(steel,.12,TT-20.2,.12,CX+u,(TT+20.2)/2,z+v);
    b(yel,3.4,1.3,2.2,CX,20.1,z); b(dark,3.44,.3,2.24,CX,20.1,z); b(steel,.5,1.6,.5,CX,18.9,z); }
  add(box(1.6,1.5,16,.1),yel,CX,17.8,7.4); for(let i=0;i<8;i++) b(dark,1.66,1.56,.5,CX,17.8,.4+i*2);
  for(const z of[.6,5,9.8,14.2]){ b(steel,.4,.9,.4,CX,16.7,z); add(new THREE.TorusGeometry(.42,.14,6,12),steel,CX,16,z); }
  // operator cab slung under the girder
  b(white,2.6,.5,2.8,CX+GW,GY-.2,15); b(glass,2.4,1.6,2.6,CX+GW,GY-1.2,15); b(white,2.7,.3,2.9,CX+GW,GY-2.1,15); for(const u of[-1,1]) for(const v of[-1,1]) b(white,.14,1.7,.14,CX+GW+u*1.2,GY-1.2,15+v*1.3);
  for(const u of[-1,1]) for(const z of[GZ0+.5,GZ1-.5]){ b(steel,.14,1.4,.14,CX+u*GW,TT+.5,z); b(red,.42,.42,.42,CX+u*GW,TT+1.3,z); }
  for(const u of[-1,1]) for(let i=0;i<5;i++) b(lamp,.7,.3,.9,CX+u*GW,GY-.1,-1+i*3);
}});
