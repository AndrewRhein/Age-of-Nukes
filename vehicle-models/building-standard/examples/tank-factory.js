// Example of the building standard: large industrial plant (game id `mill`).
// Shape comes from the job: saw-tooth glass halls, a tall bay with a tank rolling out, a crane lifting a turret.
registerBuilding({ id:'tankfactory', name:'Tank Factory', role:'Builds and repairs tanks · 4 × 4 tiles', dist:118, ty:15, build(H){
  const {skin,CONC,THREE,add,extrude,root,m,PI,V,cy,at,bg,merge,bar,bx,shade,bb,roof,face,frame,trim,STEEL,HZ,glaze,posts,hazard,shutter,unit,tank,turret,mesh,GEO,flat,lattice,pipe,RED,BLU,YEL,drum,cont,rounds,wheel,barrier,tufts,forklift,sign}=H;
  // ---------- main production hall: saw-tooth north lights running the full length ----------
  { const x0=-16,x1=4,z0=-15,z1=15,E=17,n=4,tw=(x1-x0)/n,th=6.2; bx(x0,x1,0,2.2,z0,z1,m.slab); bx(x0+.12,x1,2.2,E,z0+.12,z1-.12,m.clad); const FZ=face('z',z1-.12);
    posts(FZ,[0,1,2,3,4].map(i=>x0+.3+i*(tw-.12)),2.2,E,.3,.5); [[6.6,9.6],[12.4,15.6]].forEach(([a,b])=>glaze(FZ,x0+.8,x1-.5,a,b,14,3,{warm:.2})); { const L=[]; FZ.bb(L,x0,x1,10.7,11.1,0,.55,STEEL[1]); add(merge(L),m.beam); } trim(FZ,x0,x1,2.5,.5);
    for(let i=0;i<n;i++){ const a=x0+i*tw,b=a+tw; extrude([[a,E],[b,E],[b,E+th]],z1-z0-.24,m.clad,0,root,0); roof([a-.05,E+.12,z0-.5],[0,0,z1-z0+1],[tw-.1,th,0],m.sheetX2,1.9,2.6);
      const F=face('x',b); glaze(F,z0+.5,z1-.5,E+.55,E+th-.3,15,4,{warm:.1,d:.12,fr:0}); const L=[]; bb(L,b-.35,b+.5,E+th-.12,E+th+.3,z0-.7,z1+.7,shade(STEEL[2],.1)); bb(L,b-.05,b+.45,E+.1,E+.5,z0-.4,z1+.4,STEEL[1]); for(let k=0;k<=5;k++){ const z=z0+.4+k*(z1-z0-.8)/5; bb(L,b,b+.34,E+.5,E+th,z-.16,z+.16,STEEL[0]); } FZ.bar(L,[a,E+.1],[b,E+th],.42,.5,STEEL[1]); FZ.bar(L,[b,E],[b,E+th],.42,.5,STEEL[1]); add(merge(L),m.beam); }
    { const L=[]; FZ.bar(L,[x0,E],[x1,E],.4,.5,STEEL[1]); add(merge(L),m.beam); } shutter(FZ,-9.6,-3.4,.1,5.6); hazard(FZ,-10.2,-9.6,0,5.7,0,.6,1); hazard(FZ,-3.4,-2.8,0,5.7,0,.6,1); bx(-10.4,-2.6,5.6,6.2,z1-.1,z1+.7,m.slab); }

  // skins: small lapped sheets over every wall, so no big flat face catches the light at once
  const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q)}), blocks={tw:2.3,th:1.5,cols:CONC,mt:m.any};
  { const FZ=face('z',14.86), W=[[-15.4,3.7,6.2,10],[-15.4,3.7,12,16]]; skin(FZ,-15.8,3.9,2.3,16.8,{holes:W}); skin(flip(face('x',-15.86)),-14.8,14.8,2.3,16.8,{}); skin(flip(face('z',-14.86)),-15.8,3.9,2.3,16.8,{}); for(let i=0;i<4;i++){ const a=-16+i*5; skin(FZ,a+.2,a+4.8,17.1,23.2,{top:x=>17+6.2*(x-a)/5-.25}); } skin(FZ,-16,4,.05,2.15,{...blocks,holes:[[-10.4,-2.6,0,2.2]]}); }

  // ---------- tall assembly bay: shutter up, tanks on the line, one rolling out ----------
  const DZ=[-13,-3.4], DH=11, BH=22.8; { const x0=4,x1=16,z0=-16,z1=-.4,F=face('x',x1),B=face('z',z1);
    [[z0,DZ[0]],[DZ[1],z1]].forEach(([a,b])=>{ bx(x1-.5,x1,0,2.2,a,b,m.slab); bx(x1-.5,x1,2.2,BH,a,b,m.clad); }); bx(x1-.5,x1,DH,BH,DZ[0],DZ[1],m.clad); bx(x0,x1,0,BH,z0,z0+.4,m.clad); bx(x0,x1-.02,0,BH,z1-.4,z1,m.clad); bx(x0,x0+.4,0,BH,z0,z1,m.clad); bx(x0,x1,BH-.3,BH,z0,z1,m.deck);
    [[x0,x1+.4,z1-.5,z1+.3],[x1-.5,x1+.4,z0-.3,z1+.3],[x0,x1+.4,z0-.3,z0+.5],[x0-.1,x0+.6,z0-.3,z1+.3]].forEach(q=>bx(q[0],q[1],BH,BH+.75,q[2],q[3],m.slab));
    bx(x0+.4,x1+.2,0,.16,z0+.4,z1-.4,m.inC); bx(x0+.42,x0+.6,.1,BH-.4,z0+.4,z1-.4,m.inC); bx(x0+.5,x1-.5,.1,BH-.4,DZ[0]-1.2,DZ[0]-1.0,m.inC); 
    { const L=[]; for(let i=0;i<3;i++){ const x=7+i*3; bb(L,x-.25,x+.25,DH+.4,DH+.9,z0+.4,z1-.4,[190,140,40]); } add(merge(L),m.inS); [-11,-8.2,-5.4].forEach(z=>bx(6,15,DH+.2,DH+.45,z-.2,z+.2,m.lamp)); }
    // door frame, hazard posts, rolled shutter, light strip
    hazard(F,DZ[0]-.8,DZ[0],0,DH,-.2,.7,1); hazard(F,DZ[1],DZ[1]+.8,0,DH,-.2,.7,1); F.bx(DZ[0]-1.0,DZ[1]+1.0,DH,DH+.75,-.1,.95,m.steel); shutter(F,DZ[0],DZ[1],DH-2.2,DH,[168,174,164]); trim(F,z0,z1+.1,DH+1.25,.55); trim(B,x0,x1,DH+1.25,.4);
    posts(F,[z0+.25,z1-.25],2.2,BH,.28,.46);
    { const D0=DZ[0]-.8,D1=DZ[1]+.8; skin(F,z0+.1,z1-.1,2.3,BH-.1,{holes:[[D0,D1,0,DH+.8],[z0+1,z1-1,DH+2.4,DH+5.2]]}); [[z0,D0],[D1,z1]].forEach(([a,b])=>skin(F,a,b,.05,2.15,blocks)); skin(B,x0+.1,x1-.1,14.2,BH-.1,{}); skin(flip(face('z',z0)),x0+.1,x1-.1,.1,BH-.1,{}); skin(flip(face('x',x0)),z0+.1,z1-.1,16.9,BH-.1,{}); }
    // plant sign: pale tank silhouette on a dark board
    { const c=(DZ[0]+DZ[1])/2,y=BH-5.2; glaze(F,z0+1.2,z1-1.2,DH+2.6,DH+5.0,9,2,{warm:.15}); posts(F,[c],DH+5.4,BH,.2,.3); bx(x1+.1,x1+.34,y-1.0,y+2.3,c-4.3,c+4.3,m.black); const L=[[1,.0,3.0,.0,.75],[1,.0,2.55,.65,1.15],[1,-.35,1.25,1.1,1.85]].map(([_,o,w,a,b])=>[c+o-w,c+o+w,a,b]); const G=[]; L.forEach(([a,b,h0,h1])=>F.bb(G,a,b,y-.75+h0*1.35,y-.75+h1*1.35,.34,.5,[150,144,128])); F.bb(G,c+.7,c+3.7,y-.75+1.92,y-.75+2.3,.34,.5,[150,144,128]); add(merge(G),m.sign); const W=[]; for(let i=0;i<5;i++) F.bb(W,c-2.55+i*1.12,c-1.95+i*1.12,y-.62,y-.06,.5,.56,[20,18,16]); add(merge(W),m.sign); [-3.4,3.4].forEach(o=>bx(x1,x1+.3,y+2.2,y+2.8,c+o-.15,c+o+.15,m.dark)); }
    // roof plant
    unit(8.2,BH,-12.6,3.2,1.5,4.4,2); unit(12.6,BH,-12.4,2.4,1.3,2.6); unit(12.4,BH,-4.2,2.6,1.5,3.6,2); { const L=[]; bb(L,6.6,7.5,BH+.4,BH+1.3,-10.4,-2.2,[150,152,148]); bb(L,6.6,11.2,BH+.4,BH+1.2,-3.0,-2.2,[138,140,138]); for(let i=0;i<6;i++) bb(L,6.5,7.6,BH+.35,BH+1.36,-10+i*1.4,-9.85+i*1.4,[90,92,92]); [-9,-5].forEach(z=>bb(L,6.8,7.3,BH,BH+.5,z-.2,z+.2,[70,70,70])); add(merge(L),m.any); } }

  // ---------- low workshop and offices: concrete, ribbon glazing, second shutter ----------
  { const x0=4,x1=15,z0=-.4,z1=14,H=13.2,FX=face('x',x1),FZ=face('z',z1); bx(x0,x1,0,H,z0,z1,m.slab); bx(x0,x1+.5,H,H+.9,z0,z1+.5,m.slab); bx(x0+.3,x1-.1,H+.8,H+.95,z0,z1-.1,m.deck); trim(FX,z0+.1,z1+.4,H+.45,.62); trim(FZ,x0,x1+.4,H+.45,.62);
    glaze(FX,.6,z1-.6,9.4,11.8,12,2,{warm:.2}); glaze(FZ,x0+.7,x1-.6,9.4,11.8,9,2,{warm:.2}); FX.bx(z0,z1,7.6,8.1,0,.45,m.steel); FZ.bx(x0,x1,7.6,8.1,0,.45,m.steel); glaze(FX,7.8,z1-.6,4.2,6.8,6,2,{warm:.25}); glaze(FZ,x0+.7,x1-.6,4.2,6.8,9,2,{warm:.3}); glaze(FZ,x0+.7,8.6,1.0,2.7,4,1,{warm:.4}); shutter(FX,.9,6.3,.1,5.9,[176,120,60]); hazard(FX,.3,.9,0,6.0,0,.55,1); hazard(FX,6.3,6.9,0,6.0,0,.55,1); FX.bx(.1,7.1,5.9,6.5,0,.9,m.steel); FX.bx(9.6,11.2,.1,2.8,0,.2,m.dark); FX.bx(9.1,11.7,2.9,3.15,0,1.3,m.steel); posts(FX,[7.35,z1-.25],0,H,.24,.4); posts(FZ,[x0+.3,9.3,x1-.25],0,H,.24,.4);
    { const wx=[[.3,13.7,9.1,12.1],[7.5,13.7,3.9,7.1],[0,7.3,0,6.6],[9.1,11.7,0,3.2],[-1,15,7.5,8.2]], wz=[[4.4,14.7,9.1,12.1],[4.4,14.7,3.9,7.1],[4.4,8.9,.7,3],[3,16,7.5,8.2]]; skin(FX,z0+.1,z1-.1,.05,H-.1,{...blocks,holes:wx}); skin(FZ,x0+.1,x1-.1,.05,H-.1,{...blocks,holes:wz}); }
    unit(12.4,H+.9,11.4,2.8,1.4,3.0); unit(6.4,H+.9,11.6,2.4,1.2,2.4); { const x=6.0,z=6.6; add(cy(.16,.2,2.4,8),m.steel,x,H+2,z); const g=new THREE.SphereGeometry(1.5,16,6,0,PI*2,0,1.05); g.rotateX(PI); g.translate(0,1.5,0); g.rotateZ(-.75); g.rotateY(-.5); const q=add(g,m.dish,x+.2,H+3.2,z); bar([x+.2,H+3.2,z],[x+1.3,H+4.6,z+.6],.07,m.dark,4); } }

  // ---------- exhaust stacks: steel, guyed on a frame behind the bay ----------
  [[6.4,-18.4,42,1.25],[9.6,-18.4,37,1.15],[12.6,-18.4,32,1.1]].forEach(([x,z,h,r],q)=>{ const L=[],n=Math.round(h/1.5); for(let j=0;j<n;j++) L.push([at(cy(r,r,h/n-.1,14),x,(j+.5)*h/n,z),shade([164,166,162],.42)]); add(merge(L),m.any); add(cy(r-.1,r-.1,h-.2,12),m.black,x,h/2,z); add(cy(r+.16,r+.16,.4,14),m.dark,x,h,z); add(cy(r+.08,r+.08,1.5,14),m.team,x,h-1.9,z); add(cy(r+.09,r+.09,.7,14),m.signW,x,h-3.4,z); });
  { const L=[]; [6,14,22,29].forEach(y=>bb(L,4.9,13.9,y,y+.3,-17.25,-16.95,STEEL[0])); [4.9,13.7].forEach(x=>bb(L,x,x+.3,0,29.3,-17.25,-16.95,STEEL[1])); [6.4,9.4,12.4].forEach(x=>bb(L,x-.15,x+.15,22,22.3,-17.8,-15.8,STEEL[0])); add(merge(L),m.beam); }

  // ---------- tower crane standing on the workshop roof, turret on the hook ----------
  { const X=9.4,Z=3.6,y0=14,y1=31,L=[],Yq=[222,160,38],w=.85; const lat=(A,B,ux,uy)=>{ /* square lattice between A and B */ const a=V(...A),b=V(...B),n=Math.round(a.distanceTo(b)/1.6); const c=[[1,1],[1,-1],[-1,-1],[-1,1]].map(([i,j])=>ux.clone().multiplyScalar(i*w).addScaledVector(uy,j*w)); c.forEach((o,k)=>{ L.push([bg(a.clone().add(o).toArray(),b.clone().add(o).toArray(),.13,.13,4),shade(Yq,.2)]); for(let i=0;i<n;i++){ const p=a.clone().lerp(b,i/n).add(c[k]),q=a.clone().lerp(b,(i+1)/n).add(c[(k+1)%4]); L.push([bg(p.toArray(),q.toArray(),.075,.075,4),shade(Yq,.3)]); } }); };
    lat([X,y0,Z],[X,y1,Z],V(1,0,0),V(0,0,1)); lat([X-6.5,y1+1,Z],[X+11.4,y1+1,Z],V(0,1,0),V(0,0,1)); [[X+9,y1+1.6],[X-5.4,y1+1.6]].forEach(q=>L.push([bg([X,y1+5,Z],[q[0],q[1],Z],.08,.08,4),[60,54,44]])); [-.7,.7].forEach(o=>L.push([bg([X+o,y1+1.6,Z],[X,y1+5,Z],.14,.14,4),Yq])); bb(L,X-1.5,X+1.5,y0-.5,y0+.4,Z-1.5,Z+1.5,[140,138,130]); add(merge(L),m.any);
    bx(X-6.6,X-4.6,y1-1.2,y1+.8,Z-.9,Z+.9,m.slab); bx(X+.8,X+2.3,y1-1.7,y1+.2,Z+.5,Z+2.0,m.yel); bx(X+1.0,X+2.4,y1-1.3,y1-.4,Z+.7,Z+2.1,m.signG);
    const hx=X+8.6,ty=16.5; bx(hx-.7,hx+.7,y1-.2,y1+.3,Z-.7,Z+.7,m.dark); [-.25,.25].forEach(o=>bar([hx+o,ty+3,Z],[hx+o,y1,Z],.08,m.dark,4)); bx(hx-.5,hx+.5,ty+2.6,ty+3.4,Z-.35,Z+.35,m.yel); [[-1,-.9],[1,-.9],[-1,.9],[1,.9]].forEach(([a,b])=>bar([hx+a,ty+.95,Z+b],[hx,ty+2.7,Z],.06,m.dark,4)); const t=turret(m.hull,m.dark); t.scale.setScalar(1.25); t.position.set(hx,ty,Z); t.rotation.y=-.5; }

  // ---------- tanks: primer hull on the line, finished one driving out ----------
  { const zc=(DZ[0]+DZ[1])/2; tank(8.4,zc,0,{hull:m.inP,dark:m.inS,turret:0}).scale.setScalar(1.2); tank(18.6,zc,0,{aim:.0}).scale.setScalar(1.3); const L=[]; for(let i=0;i<4;i++) for(let j=0;j<3;j++) bb(L,16.1+j*2.3,18.3+j*2.3,0,.14,DZ[0]+i*2.4+.05,DZ[0]+(i+1)*2.4-.1,shade([150,146,136],.3)); add(merge(L),m.any); bx(15.2,17.4,0,.14,.6,6.6,m.slab); }

  // ---------- finish: trims, downpipes, lamps, ladders, rails, access ----------
  { const L=[],Q=[],W=[214,220,222],DK=[52,60,66],LT=[255,226,160]; const lampAt=(F,s,y)=>{ F.bb(L,s-.4,s+.4,y,y+.3,0,.95,DK); F.bb(Q,s-.32,s+.32,y-.12,y,.12,.88,LT); };
    const FX=face('x',16),OX=face('x',15),HZ=face('z',15),OZ=face('z',14);
    // eaves, corner trims and downpipes
    [[4.0,-.3],[15.9,-.3]].forEach(([x,z])=>bb(L,x-.16,x+.2,13.9,22.8,z-.1,z+.24,W)); bb(L,15.9,16.24,2.2,22.8,-.6,-.3,W); bb(L,15.9,16.24,2.2,22.8,-16.1,-15.8,W); bb(L,14.9,15.22,0,13.2,13.8,14.2,W);
    [-16,-6,3.9].forEach(x=>pipe(L,[[x+.3,16.6,15.35],[x+.3,.2,15.35]],.13,W)); pipe(L,[[16.35,22.4,-15.2],[16.35,.2,-15.2]],.14,W); pipe(L,[[15.35,12.9,7.3],[15.35,.2,7.3]],.13,W);
    // roof edge rails on the bay and the workshop
    const rail=(pts,y)=>{ for(let i=0;i<pts.length-1;i++){ const [a,b]=[pts[i],pts[i+1]],n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/1.7)); [.6,1.15].forEach(h=>L.push([bg([a[0],y+h,a[1]],[b[0],y+h,b[1]],.06,.06,4),YEL])); for(let k=0;k<=n;k++){ const x=a[0]+(b[0]-a[0])*k/n,z=a[1]+(b[1]-a[1])*k/n; L.push([bg([x,y-.1,z],[x,y+1.15,z],.06,.06,4),YEL]); } } }; rail([[4.2,-.35],[16.1,-.35],[16.1,-15.9]],BH+.75); rail([[4.4,14.2],[15.2,14.2],[15.2,.2]],14.1);
    // caged ladder up the bay corner, door lamps, bay number, warning lights
    for(let y=.5;y<23.4;y+=.55) FX.bb(L,-2.05,-1.25,y,y+.09,.3,.42,DK); [-2.1,-1.24].forEach(s=>FX.bb(L,s,s+.1,.3,24,.28,.44,DK)); [6,10,14,18].forEach(y=>FX.bb(L,-2.3,-1.0,y,y+.12,.2,1.0,YEL));
    [-13.9,-8.2,-2.6].forEach(s=>lampAt(FX,s,12.6)); [-11.6,-1.4].forEach(s=>lampAt(HZ,s,5.0)); lampAt(HZ,-6.5,6.5); [.1,7.1,12.6].forEach(s=>lampAt(OX,s,8.4)); [5.6,10.4,14.2].forEach(s=>lampAt(OZ,s,8.4)); [[16.1,-.35],[16.1,-15.9],[4.2,-.35]].forEach(([x,z])=>{ add(new THREE.SphereGeometry(.26,8,6),m.lamp,x,BH+2.05,z); });
    FX.bb(L,-15.6,-13.9,8.4,10.4,.2,.34,[44,98,150]); [[-15.0,-14.5,8.7,10.1]].forEach(q=>FX.bb(L,q[0],q[1],q[2],q[3],.34,.42,[240,244,244]));
    // window mullion fins and sills in pale metal
    [[6.3,9.9],[12.1,15.9]].forEach(([a,b])=>{ HZ.bb(L,-15.4,3.7,a-.05,a+.2,0,.55,W); HZ.bb(L,-15.4,3.7,b-.2,b+.05,0,.45,W); [-15.4,-10.7,-5.9,-1.1,3.5].forEach(x=>HZ.bb(L,x,x+.2,a,b,0,.45,W)); }); [[OX,.3,13.7],[OZ,4.4,14.7]].forEach(([F,a,b])=>[[9.15,12.05]].forEach(([c,d])=>{ F.bb(L,a,b,c-.1,c+.15,0,.5,W); F.bb(L,a,b,d-.1,d+.15,0,.42,W); }));
    // duct and cable tray across the workshop wall, transformer by the stacks
    pipe(L,[[15.6,8.8,8.6],[15.6,8.8,13.4]],.2,[176,184,188]); bb(L,15.0,16.6,.1,2.2,-18.9,-17.1,[96,120,112]); for(let i=0;i<5;i++) bb(L,16.6,16.9,.3,2,-18.7+i*.34,-18.55+i*.34,[116,140,132]);
    mesh(L); mesh(Q,m.sign); }

  // ---------- modern clutter along the walls ----------
  const P=[]; [[16.0,-1.0,BLU],[16.1,-2.3,RED],[16.2,8.4,BLU],[17.4,8.9,YEL],[3.0,16.0,RED],[1.6,16.1,BLU],[2.3,17.2,RED]].forEach(q=>drum(P,...q));
  cont(8.4,0,16.6,[176,66,40]); cont(8.8,2.75,16.5,[58,104,128]); cont(-13.4,0,17.2,[86,112,66]);
  rounds(P,16.6,11.0); rounds(P,16.8,13.6); rounds(P,13.8,16.4); wheel(P,-1.0,16.2,4); wheel(P,-1.4,18.1,2); wheel(P,17.6,-14.8,3);
  { const x=-6.6,z=18; [-1.9,1.9].forEach(o=>{ [-.9,.9].forEach(q=>P.push([at(GEO(.2,1.9,.2),x+o,.95,z+q),YEL])); [.6,1.4].forEach(h=>P.push([at(GEO(.2,.16,2.0),x+o,h,z),YEL])); }); [[.8,-.55],[.8,.05],[.8,.6],[1.6,-.3],[1.6,.35]].forEach(([y,q])=>{ P.push([bg([x-3.2,y,z+q],[x+3.2,y,z+q],.2,.16,10),shade([92,98,66],.3)],[bg([x-.6,y,z+q],[x+.5,y,z+q],.28,.28,10),[62,66,46]]); }); }
  mesh(P); forklift(20.8,3.4,0); [[20.6,8.0,.05],[20.9,11.4,-.04],[19.2,-16.4,PI/2]].forEach(q=>barrier(...q)); tufts([[-15.8,15.6],[3.6,15.5],[15.6,14.6],[16.6,-15.9],[21.2,9.6],[-10,18.6]]);
}});
