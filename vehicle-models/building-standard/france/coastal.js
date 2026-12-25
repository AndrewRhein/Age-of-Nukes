// French coastal battery (fr-coastal), 3 × 3 tiles: the same plan as `coastal`. Kept: the casemate buried in earth on its flanks, the sloped front,
// one heavy gun in an armoured turret on the roof with the barrel run out toward +X, the magazine entrance with its davit, the fire-control tower.
// French: warm cream concrete with cut-stone copings, a pale grey naval turret with a domed sighting cupola and a pleated white gun boot, dark green
// magazine doors under the sign BATTERIE, and the fire control in a round limestone lighthouse with an iron gallery and a slate lantern cap.
// MOVING PARTS ARE THE SAME AS `coastal`: group `gun` pivots at (TX,0,TZ), `rangefinder` on the tower; the barrel starts at the same mantlet
// point TRN, with the same length BL and elevation BEL. Never change these without the US file.
{
// ---------- shared by every state, so nothing shifts between them (metres) ----------
const CX0=-14.2, CX1=8.6, CZ0=-9.6, CZ1=9.6, CH=6.4;            // casemate box and roof height
const BW=5.8, GX=1.9, GH=CH-1.9;                                  // berm width; front glacis run and height
const SL=[[-7.2,-1.2],[1.2,7.2]], SY=[GH+.6,GH+1.35];              // observation slits in the strip above the glacis                                                     // earth berm width on the flanks and back
const EX0=-4.6, EX1=2.4;                                          // magazine entrance cut in the +Z berm
const TX=-4.6, TZ=0, TR=5.3;                                      // gun house centre and turret ring radius
const GY0=CH+.9, GY1=GY0+4.2;                                     // gun house: underside, roof
const TRN=[TX+5.3,GY0+1.6,TZ];                                   // trunnion / mantlet point
const BL=15.4, BEL=.07;                                           // barrel length and elevation
const FX0=-13.4, FX1=-8.6, FZ0=-9.0, FZ1=-4.2, FH=CH+11.4;        // fire-control tower on the back corner
const BOT=[[4.9,-2.3],[4.9,2.3],[1.8,3.9],[-5.6,3.9],[-6.4,3.0],[-6.4,-3.0],[-5.6,-3.9],[1.8,-3.9]].map(([x,z])=>[x*1.18,z*1.12]);
const TOP=[[3.3,-2.2],[3.3,2.2],[.9,3.44],[-5.2,3.44],[-5.95,2.6],[-5.95,-2.6],[-5.2,-3.44],[.9,-3.44]].map(([x,z])=>[x*1.18,z*1.12]);
const ARM=[[150,160,164],[141,151,156],[159,168,171],[146,156,160],[154,164,167]], ARD=[84,94,100];     // pale navy-grey armour plates
const RK=H=>H.frKit||(H.frKit=FR(H));
const PREC=[[208,199,176],[199,190,167],[216,208,186],[190,181,159]];                      // cream concrete
const LX=(FX0+FX1)/2, LZ=(FZ0+FZ1)/2, LR0=3.0, LR1=2.55, LGY=FH-3.2;      // lighthouse: axis, foot and head radius, gallery floor
const RC={kind:'tent',x:LX,z:LZ,r:2.75,rt:1.35,n:12,y:FH,h:.95,over:.5,mat:'slate',fine:.5,s:.5,band:0,snow:0,finial:0};      // slate cap of the lantern
const DK=[52,60,66], LT=[255,226,160], W=[214,220,222];
const SC=[[142,132,113],[122,113,97],[156,146,126],[104,97,85]];
const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt),bar:F.bar});

registerBuilding({ id:'fr-coastal', name:'French Coastal Battery', role:'Bombards naval targets · 3 × 3 tiles', dist:88, ty:9, seed:242,
// watching the sea: the gun house traverses slowly a few degrees either side of +X while the rangefinder on the
// fire-control tower sweeps a wider arc a quarter cycle ahead of it, as if the director leads and the gun follows
anim:{ frames:16, fps:6, run(root,t){ const a=2*Math.PI*t, g=root.getObjectByName('gun'), r=root.getObjectByName('rangefinder'); if(g) g.rotation.y+=.22*Math.sin(a); if(r) r.rotation.y+=.5*Math.sin(a+Math.PI/2)-.5; } },

build(H){
  const {m,mesh,bb,bx,bg,shade,pick,face,trim,pipe,rounds,drum,YEL,RED,GRN,tufts}=H;
  casemate(H); berms(H); entrance(H); roofkit(H);
  ring(H);
  // the gun house and barrel go on one group pivoting on the turret ring, so the standing battery can traverse
  { const n0=H.root.children.length; gunhouse(H); barrel(H); const kids=H.root.children.slice(n0), g=H.group(TX,0,TZ); g.name='gun'; kids.forEach(k=>{ g.add(k); k.position.x-=TX; k.position.z-=TZ; }); }
  tower(H); davit(H);
  { const P=[]; rounds(P,EX0+1.4,CZ1+3.6); rounds(P,EX0+3.6,CZ1+3.8); drum(P,EX1+.9,CZ1+4.2,GRN); drum(P,EX1+.9,CZ1+3.0,RED); mesh(P); }
  tufts([[CX1+1.2,-10.6],[CX1+1.6,7.4],[-15.6,12.8],[12.6,11.4],[-6,14.6],[4,-13.6]]);
},

// 1: base slab, first lift of the casemate walls with starter bars, turret ring footing, shuttering and bars on site
build1(H){
  const {m,mesh,bb,bx,shade,pick,face,skin,siteboard,PRIMER,CONC,YEL}=H, L=[];
  bx(CX0,CX1,0,.5,CZ0,CZ1,m.slab);
  const lift=1.9; [[CX0,CX0+.9,CZ0,CZ1],[CX1-.9,CX1,CZ0,CZ1],[CX0,CX1,CZ0,CZ0+.9],[CX0,CX1,CZ1-.9,CZ1]].forEach(([a,b,c,d],k)=>{ const len=Math.max(b-a,d-c),n=Math.round(len/2.3); for(let i=0;i<n;i++){ if(k===1&&i>n*.7) continue; const u=i/n,v=(i+1)/n; b-a>d-c?bb(L,a+(b-a)*u+.04,a+(b-a)*v-.04,.5,lift,c,d,shade(pick(PREC),.15)):bb(L,a,b,.5,lift,c+(d-c)*u+.04,c+(d-c)*v-.04,shade(pick(PREC),.15)); } });
  for(let i=0;i<20;i++){ const x=CX0+.45+i*(CX1-CX0-.9)/19; [CZ0+.45,CZ1-.45].forEach(z=>bb(L,x-.05,x+.05,lift,lift+1.2,z-.05,z+.05,[120,84,60])); }
  for(let i=0;i<14;i++){ const z=CZ0+.45+i*(CZ1-CZ0-.9)/13; bb(L,CX0+.4,CX0+.5,lift,lift+1.2,z-.05,z+.05,[120,84,60]); }
  for(let k=0;k<16;k++){ const t=k/16*Math.PI*2; bb(L,TX+Math.cos(t)*3.2-.3,TX+Math.cos(t)*3.2+.3,.5,1.6,TZ+Math.sin(t)*3.2-.3,TZ+Math.sin(t)*3.2+.3,[150,148,142]); }
  for(let i=0;i<4;i++) for(let k=0;k<2;k++) bb(L,-1+i*2.5,1.2+i*2.5,.5+k*.4,.86+k*.4,CZ1+1.4,CZ1+3.0,shade([182,146,98],.2));
  for(let i=0;i<6;i++) bb(L,-10,-3,.5+(i>>1)*.36,.82+(i>>1)*.36,-3+(i%2)*.6,-2.55+(i%2)*.6,shade(PRIMER[0],.3));
  [[CX1+.4,CZ0+.2],[CX1+.4,CZ1-.2]].forEach(([x,z])=>bb(L,x-.12,x+.12,0,1.7,z-.12,z+.12,YEL)); mesh(L);
  siteboard(CX1+1.4,3.4,0);
},

// 2: back and far walls cast full height, the sunlit front and the near wall still one lift high with bars showing;
// the roof slab poured over the back half on falsework, steel props and timber joists under the front half, ring set, tower frame up
build2(H){
  const {m,mesh,bb,bx,bg,shade,pick,face,skin,siteboard,scaffold,steelframe,PRIMER,CONC,YEL}=H, P={tw:2.3,th:1.5,cols:PREC,mt:m.any}, top=CH-.2, low=2.6;
  bx(CX0,CX1,0,.5,CZ0,CZ1,m.slab);
  // shells: back (-X) and far (-Z) full height, front (+X) and near (+Z) one lift
  bx(CX0,CX0+.9,.5,top,CZ0,CZ1,m.slab); bx(CX0,CX1,.5,top,CZ0,CZ0+.9,m.slab); bx(CX1-.9,CX1,.5,low,CZ0,CZ1,m.slab); bx(CX0,CX1,.5,low,CZ1-.9,CZ1,m.slab); bx(CX0,EX0+.6,low,top,CZ1-.9,CZ1,m.slab);
  skin(flip(face('x',CX0)),CZ0+.1,CZ1-.1,.05,top,P); skin(flip(face('z',CZ0)),CX0+.1,CX1-.1,.05,top,P); skin(face('x',CX1),CZ0+.1,CZ1-.1,.05,low,P); skin(face('z',CZ1),CX0+.1,CX1-.1,.05,low,{...P,holes:[[EX0+.6,EX1-.6,0,4.4]]}); skin(face('z',CZ1),CX0+.1,EX0+.6,low,top,P);
  skin(face('x',CX0+.9),CZ0+.95,CZ1-.95,.5,top,P); skin(face('z',CZ0+.9),CX0+.95,CX1-.95,.5,top,P);   // inner faces seen through the open front
  const L=[], R2=[120,84,60];
  // starter bars along the low walls, ready for the next lift
  for(let z=CZ0+.6;z<CZ1-.5;z+=.7) bb(L,CX1-.5,CX1-.4,low,low+1.3,z-.05,z+.05,R2); for(let x=EX0+1;x<CX1-.5;x+=.7) bb(L,x-.05,x+.05,low,low+1.3,CZ1-.5,CZ1-.4,R2);
  // roof: back half poured on precast, front half joists and beams on a forest of props
  const xm=CX0+(CX1-CX0)*.5; for(let i=0;i<3;i++) for(let j=0;j<5;j++) bb(L,CX0+.6+i*(xm-CX0-.6)/3+.05,CX0+.6+(i+1)*(xm-CX0-.6)/3-.05,top-.3,top,CZ0+.6+j*(CZ1-CZ0-1.2)/5+.05,CZ0+.6+(j+1)*(CZ1-CZ0-1.2)/5-.05,shade(pick(PREC),.12));
  for(let x=xm+.6;x<CX1-.6;x+=2.3){ bb(L,x-.18,x+.18,top-.6,top-.3,CZ0+.6,CZ1-.6,shade([196,150,92],.15)); for(let z=CZ0+1.4;z<CZ1-1;z+=2.4) L.push([bg([x,.5,z],[x,top-.6,z],.06,.06,4),[176,182,186]]); }
  for(let z=CZ0+.9;z<CZ1-.6;z+=.8) bb(L,xm,CX1-.6,top-.3,top-.18,z-.07,z+.07,shade([196,150,92],.15));
  // turret ring set on the roof line, bars and form panels stacked on the slab
  for(let k=0;k<20;k++){ const t=k/20*Math.PI*2; bb(L,TX+Math.cos(t)*TR-.3,TX+Math.cos(t)*TR+.3,top,CH+.6,TZ+Math.sin(t)*TR-.3,TZ+Math.sin(t)*TR+.3,[120,128,126]); }
  for(let k=0;k<5;k++) bb(L,CX1+1,CX1+3.2,k*.14,k*.14+.12,-8.4,-6.6,shade([196,150,92],.2)); for(let k=0;k<6;k++) L.push([bg([CX1+.8,.1+k*.07,4.2+k*.15],[CX1+3.6,.1+k*.07,4.4+k*.15],.05,.05,4),R2]);
  mesh(L);
  tower(H,{upto:.55}); { const L2=[],n=8; for(let k=0;k<n;k++){ const t=k/n*2*Math.PI,r=LR0+.7; L2.push([bg([LX+Math.cos(t)*r,CH-.2,LZ+Math.sin(t)*r],[LX+Math.cos(t)*r,FH-3.4,LZ+Math.sin(t)*r],.08,.08,4),[176,182,186]]); for(const y of [CH+2.4,CH+4.8,CH+7.2]) L2.push([bg([LX+Math.cos(t)*r,y,LZ+Math.sin(t)*r],[LX+Math.cos(t+2*Math.PI/n)*r,y,LZ+Math.sin(t+2*Math.PI/n)*r],.16,.16,4),shade([196,150,92],.2)]); } mesh(L2); }
  scaffold(face('x',CX1),CZ0+.4,CZ1-.4,low+.4); scaffold(face('z',CZ1),EX1-.6,CX1-.6,low+.4);
  siteboard(CX1+2.6,-6,0);
},

// 3: casemate finished, earth placed on the back and far flank, near berm half built; gun house half plated, barrel waiting on the roof
build3(H){
  const {m,mesh,bb,bx,bg,shade,pick,face,skin,siteboard,scaffold,PRIMER}=H;
  casemate(H); berms(H,{near:.5}); entrance(H,{doors:0}); roofkit(H); ring(H);
  gunhouse(H,{plated:(i,u,v)=>i>=3&&i<=6||v<.5});
  { const L=[]; [[1.6,4.2],[5.4,4.2]].forEach(([x,z])=>{ bb(L,x-.5,x+.5,CH+.12,CH+.9,z-.9,z+.9,[200,160,44]); }); mesh(L); barrelGeo(H,[.6,CH+1.5,4.2],0,0,{len:BL-1.6}); }
  tower(H,{cab:0}); scaffold(face('x',FX1),FZ0,FZ1,FH-CH-1.5,.35);
  siteboard(CX1+1.4,-6,0);
},

// 1: hit: the gun house torn open and burnt, barrel dropped onto the glacis, tower top blown off, roof cracked and scorched
destroyed1(H){
  const {m,mesh,bb,bx,bg,shade,pick,face,broken,rubble,scorch,trim,BURNT}=H;
  scorch(CX0-1,CX1+5,CZ0-2,CZ1+4); casemate(H,{burnt:1}); berms(H,{burnt:1}); entrance(H,{burnt:1}); ring(H,{burnt:1});
  gunhouse(H,{burnt:1,plated:(i,u,v)=>i===9?(u+v)%.5<.22:v<.4||(i>=3&&i<=6&&v<.7)||(i===7&&u>.5)});
  barrelGeo(H,[TRN[0]-.4,TRN[1]-.4,TRN[2]+.3],-.14,.16,{burnt:1,len:BL-1});
  tower(H,{burnt:1});
  rubble(CX1+GX-.2,CX1+GX+4.2,-8,8,1.3,90,{ember:.08});
  // debris and soot on the roof: torn plates, slab pieces, scorch round the gun house, embers
  { const {at,THREE,R,J}=H, L=[],S=[],E=[]; for(let i=0;i<34;i++){ const r=2+R()*22; S.push([at(new THREE.CylinderGeometry(r*.12+.6,r*.12+.6,.04,7),Math.max(CX0+1.5,Math.min(CX1-1.5,TX+J(16))),CH+.2+i*.0005,Math.max(CZ0+1.5,Math.min(CZ1-1.5,TZ+J(15)))),shade([42,38,32],.4)]); }
    for(let i=0;i<70;i++){ const x=CX0+1+R()*(CX1-CX0-2),z=CZ0+1+R()*(CZ1-CZ0-2); if(Math.hypot(x-TX,z-TZ)<TR+.3) continue; const k=R(); L.push([at(k<.6?new THREE.BoxGeometry(.5+R()*1.3,.2+R()*.3,.4+R()*1.0):new THREE.BoxGeometry(1.4+R()*1.4,.12,.5),x,CH+.35+R()*.3,z,J(.5),R()*3,J(.5)),k<.6?shade(pick(SC),.3):shade([90,94,92],.3)]); if(R()<.12) E.push([at(new THREE.BoxGeometry(.4,.12,.3),x,CH+.6,z),[255,122,32]]); }
    [[0,2.2,.7],[1.6,-1.4,-.6],[-2.4,2.8,.9]].forEach(([dx,dz,t])=>L.push([at(new THREE.BoxGeometry(1.6,.14,1.2),TX+dx,GY1+.5,TZ+dz,t,R()*3,.5),[80,82,80]]));
    mesh(S); mesh(L); if(E.length) mesh(E,m.sign); }
  RK(H).tilefall(CX0+1,FX1+5,CZ0+1,FZ1+5,22,'slate',CH+.4); trim(face('x',CX1),CZ0+.4,CZ0+6,CH-.9,.45);
},

// 2: low heap: the casemate caved in under its earth, the barrel lying across the rubble, the ring and a stub of the tower
destroyed2(H){
  const {m,mesh,bb,bx,bg,shade,pick,face,broken,rubble,scorch,BURNT}=H;
  scorch(CX0-1,CX1+5,CZ0-2,CZ1+4); berms(H,{burnt:1,low:1});
  bx(CX0,CX1,0,.8,CZ0,CZ1,m.rub); [[face('x',CX1),CZ0,CZ1],[face('z',CZ1),CX0,CX1],[flip(face('x',CX0)),CZ0,CZ1],[flip(face('z',CZ0)),CX0,CX1]].forEach(([F,a,b])=>broken(F,a,b,s=>1.6+Math.sin(s*.9)*.7,{t:.8,cols:SC}));
  rubble(CX0+.5,CX1-.5,CZ0+.5,CZ1-.5,2.1,260,{ember:.03});
  { const L=[]; for(let k=0;k<12;k++){ const t=k/12*Math.PI*2; bb(L,TX+Math.cos(t)*TR-.5,TX+Math.cos(t)*TR+.5,1.4,2.2+(k%3)*.4,TZ+Math.sin(t)*TR-.5,TZ+Math.sin(t)*TR+.5,[70,74,74]); } mesh(L); }
  barrelGeo(H,[TX+1,2.2,TZ-1.2],-.04,.35,{burnt:1,len:BL-2});
  { const L=[],n=14,{at,GEO,PI,R}=H; for(let j=0;j<5;j++) for(let i=0;i<n;i++){ if(j>2&&R()<.35*(j-2)) continue; const t=(i+(j%2)*.5)/n*2*PI; L.push([at(GEO(.7,.76,2*LR0*Math.tan(PI/n)-.04),LX+Math.cos(t)*(LR0-.2),.4+j*.78,LZ+Math.sin(t)*(LR0-.2),0,-t,0),shade(pick(SC),.14)]); } mesh(L); }
}});

// ---------- parts ----------
// triangles and lapped plates on arbitrary quads (the faceted gun house)
const tri=(p,a,b,c,r)=>{ const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]; if(n[0]*r[0]+n[1]*r[1]+n[2]*r[2]<0) p.push(...a,...c,...b); else p.push(...a,...b,...c); };
const quad=(p,a,b,c,d,r)=>{ tri(p,a,b,c,r); tri(p,a,c,d,r); };
const geo=(THREE,p)=>{ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.computeVertexNormals(); return g; };
const lerp=(A,B,t)=>A.map((v,i)=>v+(B[i]-v)*t);
function plate4(THREE,L,C,r,off,q,k=.05){ const a=[C[2][0]-C[0][0],C[2][1]-C[0][1],C[2][2]-C[0][2]],b=[C[3][0]-C[1][0],C[3][1]-C[1][1],C[3][2]-C[1][2]]; let n=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]; const l=Math.hypot(...n)||1; n=n.map(v=>v/l); if(n[0]*r[0]+n[1]*r[1]+n[2]*r[2]<0) n=n.map(v=>-v);
  const c=[0,1,2].map(i=>(C[0][i]+C[1][i]+C[2][i]+C[3][i])/4),I=C.map(P=>P.map((v,i)=>v+(c[i]-v)*k)),F=I.map(P=>P.map((v,i)=>v+n[i]*off)),B=I.map(P=>P.map((v,i)=>v-n[i]*.03)),p=[];
  quad(p,F[0],F[1],F[2],F[3],n); for(let i=0;i<4;i++){ const j=(i+1)%4; quad(p,B[i],B[j],F[j],F[i],[0,1,2].map(a=>(F[i][a]+F[j][a])/2-c[a])); } L.push([geo(THREE,p),q]); }
// cover the quad A-B-C-D (A,B along the bottom) with nu × nv plates, staggered every other row
function plates(H,L,A,B,C,D,r,nu,nv,cols,{off=.1,keep=()=>1}={}){ for(let j=0;j<nv;j++){ const s=j%2?.5:0; for(let i=-1;i<nu;i++){ const u0=Math.max(0,(i+s)/nu),u1=Math.min(1,(i+1+s)/nu); if(u1-u0<.2/nu||!keep(u0,j/nv)) continue; const v0=j/nv,v1=(j+1)/nv,P=(u,v)=>lerp(lerp(A,B,u),lerp(D,C,u),v);
  plate4(H.THREE,L,[P(u0,v0),P(u1,v0),P(u1,v1),P(u0,v1)],r,off+H.R()*.04,H.shade(H.pick(cols),.12)); } } }

// the casemate walls: precast panels over a solid core; shell leaves the core out (build stage)
// sloped front glacis: solid wedge clad in precast plates, sides closed with panels
function glacis(H,cols){ const {m,extrude,root,skin,face}=H, L=[]; const g=extrude([[CX1-.2,0],[CX1+GX,0],[CX1+GX,.3],[CX1-.2,GH+.1]],CZ1-CZ0,m.slab,(CZ0+CZ1)/2,root,0);
  plates(H,L,[CX1+GX,.3,CZ0],[CX1+GX,.3,CZ1],[CX1,GH,CZ1],[CX1,GH,CZ0],[1,.5,0],Math.round((CZ1-CZ0)/2.3),3,cols,{off:.12}); H.mesh(L);
  skin(face('z',CZ1),CX1,CX1+GX-.05,.05,GH,{tw:.95,th:1.5,cols,mt:m.any,top:x=>.3+(GH-.3)*(1-(x-CX1)/GX)});
  const K=[]; for(let i=0;i<Math.round((CZ1-CZ0)/2.3);i++){ const z0=CZ0+i*(CZ1-CZ0)/Math.round((CZ1-CZ0)/2.3); H.bb(K,CX1+GX-.05,CX1+GX+.3,0,.4,z0+.04,z0+(CZ1-CZ0)/Math.round((CZ1-CZ0)/2.3)-.04,[150,148,140]); } H.mesh(K); }
function walls(H,{top=CH,shell=0,cols=PREC}={}){ const {m,bx,skin,face}=H, P={tw:2.3,th:1.5,cols,mt:m.any}; void 0;
  if(!shell) bx(CX0,CX1,0,top,CZ0,CZ1,m.slab); else [[CX0,CX0+.9,CZ0,CZ1],[CX1-.9,CX1,CZ0,CZ1],[CX0,CX1,CZ0,CZ0+.9],[CX0,CX1,CZ1-.9,CZ1]].forEach(([a,b,c,d])=>bx(a,b,.5,top,c,d,m.slab));
  skin(face('x',CX1),CZ0+.1,CZ1-.1,shell?.05:GH,top,{...P,holes:shell?[]:SL.map(([a,b])=>[a,b,SY[0],SY[1]])}); if(!shell) glacis(H,cols); skin(face('z',CZ1),CX0+.1,CX1-.1,.05,top,{...P,holes:shell?[]:[[EX0+.6,EX1-.6,0,4.4]]}); skin(flip(face('x',CX0)),CZ0+.1,CZ1-.1,.05,top,P); skin(flip(face('z',CZ0)),CX0+.1,CX1-.1,.05,top,P); }

// casemate: walls, a heavy roof slab with a chamfered edge, observation slits with steel visors, front door, ladder, lamps
function casemate(H,{burnt=0}={}){ const {m,bx,bb,mesh,shade,pick,face,skin,trim,glaze,pdoor,hazard,YEL,STEEL}=H, F=face('x',CX1), Z=face('z',CZ1);
  walls(H,{cols:burnt?SC:PREC});
  // roof slab: thick edge beam in precast lengths, chamfered top course
  { const L=[],e=(F,a,b)=>{ const n=Math.round((b-a)/2.3); for(let i=0;i<n;i++){ const s0=a+i*(b-a)/n+.04,s1=a+(i+1)*(b-a)/n-.04,q=shade(pick(burnt?SC:PREC),.1); if(burnt&&H.R()<.3) continue; F.bb(L,s0,s1,CH,CH+.7,-.4,.45,q); F.bb(L,s0,s1,CH+.7,CH+1.0,-.6,.05,q); } };
    e(F,CZ0-.45,CZ1+.45); e(Z,CX0-.45,CX1+.45); e(flip(face('x',CX0)),CZ0-.45,CZ1+.45); e(flip(face('z',CZ0)),CX0-.45,CX1+.45); F.bb(L,CZ0,CZ1,0,.35,0,.4,[150,148,140]); Z.bb(L,CX0,CX1,0,.35,0,.4,[150,148,140]); mesh(L); }
  // roof deck: precast slabs
  { const L=[],n=Math.round((CX1-CX0)/2.3),k=Math.round((CZ1-CZ0)/2.3),w=(CX1-CX0)/n,d=(CZ1-CZ0)/k; bx(CX0+.1,CX1-.1,CH-.05,CH+.05,CZ0+.1,CZ1-.1,m.black); for(let i=0;i<n;i++) for(let j=0;j<k;j++){ const x0=CX0+i*w,z0=CZ0+j*d; if(Math.hypot(x0+w/2-TX,z0+d/2-TZ)<TR-.6&&!burnt) continue; bb(L,x0+.06,x0+w-.06,CH,CH+.18+H.R()*.03,z0+.06,z0+d-.06,shade(pick(burnt?SC:PREC),.12)); } mesh(L); }
  if(burnt){ SL.forEach(([a,b])=>F.bx(a,b,SY[0],SY[1],-.4,.02,m.black)); return; }
  { const L=[], C=RK(H); for(const z of [-9.1,-5.2,-1.6,1.6,5.2,9.1]) for(let k=0;k<4;k++){ const p=t=>[CX1+GX*(1-t)+.3,.3+(GH-.3)*t,z]; C.beam(L,p(k/4+.01),p((k+1)/4-.01),.8,.55,shade([222,213,190],.1)); } mesh(L); }
  // observation slits: dark glass behind a projecting steel visor and sill
  SL.forEach(([a,b])=>{ glaze(F,a,b,SY[0],SY[1],5,1,{warm:.2}); const L=[]; F.bb(L,a-.4,b+.4,SY[1],SY[1]+.3,0,1.1,[90,98,102]); for(let i=0;i<5;i++) F.bb(L,a+i*(b-a)/5+.05,a+i*(b-a)/5+.2,SY[1]+.05,SY[1]+.25,1.0,1.15,[60,66,70]); mesh(L); });
  trim(F,CZ0+.4,CZ1-.4,GH+.28,.42); trim(Z,EX1+.4,CX1-.4,CH-.9,.45);
  { const L=[],Q=[],lamp=(F,s,y)=>{ F.bb(L,s-.4,s+.4,y,y+.3,0,.95,DK); F.bb(Q,s-.32,s+.32,y-.12,y,.12,.88,LT); };
    [-8.4,0,8.4].forEach(s=>lamp(F,s,SY[0]+.1)); lamp(Z,EX1+1.6,5.0); lamp(Z,EX0-1.6,5.0);
    mesh(L); mesh(Q,m.sign); } }

// earth: grass slopes against the back and both flanks, cut away at the magazine entrance; near scales the +Z bank for build3
function berms(H,{near=1,burnt=0,low=0}={}){ const {m}=H, top=low?1.7:CH-1.4, W=low?BW*.8:BW;
  // along X against the flank walls: hipped toward the sunny front, square where it meets the back bank
  bank(H,CX0-.4,CX1-1.0,CZ0,-1,W,top,0,1);
  if(near>0){ const t=top*near,w=W*Math.max(.5,near); bank(H,EX1+.3,CX1-1.0,CZ1,1,w,t,0,1); bank(H,CX0-.4,EX0-.3,CZ1,1,w,t,0,0); }
  // the back bank, along Z against the back wall
  bank(H,CZ0-W*.5,CZ1+W*.5,CX0,-1,W*.62,top,0,0,'z');
  // turf: tussocks and low shrubs over every slope so no bank reads as one smooth sheet; scorched brown after a hit
  const T=[]; turf(H,T,CX0-.4,CX1-1.0,CZ0,-1,W,top,'x',burnt,60); if(near>0){ turf(H,T,EX1+.3,CX1-1.0,CZ1,1,W*Math.max(.5,near),top*near,'x',burnt,Math.round(26*near)); turf(H,T,CX0-.4,EX0-.3,CZ1,1,W*Math.max(.5,near),top*near,'x',burnt,Math.round(22*near)); }
  turf(H,T,CZ0-W*.5,CZ1+W*.5,CX0,-1,W*.62,top,'z',burnt,40); if(T.length) H.mesh(T,m.leaf); }
function turf(H,T,a0,a1,zw,s,W,top,ax,burnt,n){ const {R,J,bg,shade,pick}=H, d1=.9+(W-.9)*.45, Y=d=>d<.9?top:d<d1?top-(top*.4)*(d-.9)/(d1-.9):top*.6*(W-d)/(W-d1);
  const G=burnt?[[70,58,44],[58,50,40],[84,70,52]]:[[78,118,40],[92,130,46],[68,104,36],[104,136,52]];
  for(let i=0;i<n;i++){ const a=a0+.6+R()*(a1-a0-1.2), d=.5+R()*(W-.9), y=Y(d)-.08, x=ax==='x'?a:zw+s*d, z=ax==='x'?zw+s*d:a, big=R()<.25, k=big?9:6, sc=big?1.1:.7;
    for(let j=0;j<k;j++){ const b=R()*6.28, r=(.25+R()*.4)*sc; T.push([bg([x+Math.cos(b)*.15,y,z+Math.sin(b)*.15],[x+Math.cos(b)*r,y+(.3+R()*.45)*sc*(burnt?.6:1),z+Math.sin(b)*r],.12,.02,4),shade(pick(G),.25)]); } } }
// one earth bank: profile rows (distance from the wall, height), hipped ends where asked; ax 'x' runs along X with the wall at z=zw
function bank(H,a0,a1,zw,s,W,top,hipA,hipB,ax='x'){ const {THREE,add,m}=H, R=[[0,top],[.9,top],[.9+(W-.9)*.45,top*.6],[W,0]], p=[], P=(a,d,y)=>ax==='x'?[a,y,zw+s*d]:[zw+s*d,y,a], out=(v)=>ax==='x'?[0,0,s]:[s,0,0];
  const ea=k=>hipA&&k>0?a0-(R[k][0]-.9):a0, eb=k=>hipB&&k>0?a1+(R[k][0]-.9):a1;
  for(let k=0;k<R.length-1;k++){ const [d0,y0]=R[k],[d1,y1]=R[k+1]; quad(p,P(ea(k),d0,y0),P(eb(k),d0,y0),P(eb(k+1),d1,y1),P(ea(k+1),d1,y1),k?ax==='x'?[0,1,s]:[s,1,0]:[0,1,0]); }
  [[0,hipA,-1],[1,hipB,1]].forEach(([e,hip,dir])=>{ const E=e?eb:ea, ref=ax==='x'?[dir,.3,0]:[0,.3,dir];
    if(hip){ for(let k=0;k<R.length-1;k++){ const [d0,y0]=R[k],[d1,y1]=R[k+1]; quad(p,P(E(k),0,y0),P(E(k),d0,y0),P(E(k+1),d1,y1),P(E(k+1),0,y1),ref); } }
    else { const Q=[P(E(0),0,0),P(E(0),W,0),P(E(0),R[2][0],R[2][1]),P(E(0),.9,top),P(E(0),0,top)]; for(let i=1;i<Q.length-1;i++) tri(p,Q[0],Q[i],Q[i+1],ref); } });
  add(geo(THREE,p),m.grass); }

// magazine entrance: cut through the near berm, retaining wing walls, heavy sliding blast doors, rails, hazard edges
function entrance(H,{doors=1,burnt=0}={}){ const {m,bx,bb,mesh,shade,pick,face,skin,hazard,THREE,at,GEO}=H, Z=face('z',CZ1), cols=burnt?SC:PREC;
  // wing walls stepping down with the bank
  [EX0-.3,EX1+.3].forEach((x,k)=>{ const L=[]; for(let s=0;s<4;s++){ const z0=CZ1+s*1.1,h=CH+.4-s*1.55; for(let y=0;y<h;y+=1.5) bb(L,x-.3,x+.3,y+.03,Math.min(h,y+1.5),z0+.03,z0+1.07,shade(pick(cols),.16)); bb(L,x-.36,x+.36,h,h+.22,z0,z0+1.1,burnt?[100,96,92]:[222,213,190]); } mesh(L); });
  // portal frame round the door
  { const L=[]; Z.bb(L,EX0-.2,EX1+.2,4.6,5.6,0,.8,shade(pick(cols),.1)); Z.bb(L,EX0-.2,EX0+.4,0,4.6,0,.8,shade(pick(cols),.1)); Z.bb(L,EX1-.4,EX1+.2,0,4.6,0,.8,shade(pick(cols),.1)); mesh(L); }
  Z.bx(EX0+.4,EX1-.4,0,4.6,-.5,.02,m.black);
  if(doors&&!burnt){ const L=[],OD=[[48,80,64],[42,72,57],[55,89,71]],s0=EX0+.4,s1=(EX0+EX1)/2+.6; Z.bb(L,s0,s1,.05,4.5,.1,.4,OD[0]); for(let i=0;i<8;i++) Z.bb(L,s0+.1,s1-.1,.2+i*.54,.2+i*.54+.36,.4,.56,shade(pick(OD),.15)); Z.bb(L,s1-.2,s1-.05,.05,4.5,.4,.6,[60,64,66]); Z.bb(L,EX0+.4,EX1-.4,4.5,4.75,.1,.9,[70,78,84]); mesh(L); hazard(Z,EX0-.2,EX0+.2,0,4.5,.8,1.0,1); hazard(Z,EX1-.2,EX1+.2,0,4.5,.8,1.0,1); RK(H).hsign(H.face('z',CZ1+.75),(EX0+EX1)/2,5.35,'BATTERIE',{size:.82,pad:.35}); }
  if(burnt){ const L=[]; Z.bb(L,EX0+.2,EX0+3.6,0,.5,1.2,4.4,[70,74,72]); mesh(L); }
  // apron slab and trolley rails out of the door
  { const L=[]; bb(L,EX0,EX1,0,.14,CZ1,CZ1+BW+.6,[150,148,142]); [-.7,.7].forEach(o=>bb(L,(EX0+EX1)/2+o-.07,(EX0+EX1)/2+o+.07,.14,.24,CZ1-.2,CZ1+BW+.4,[90,94,96])); if(!burnt){ bb(L,(EX0+EX1)/2-.8,(EX0+EX1)/2+.8,.24,.9,CZ1+1.6,CZ1+3.0,[72,96,82]); [[-.6,1.8],[.6,1.8],[-.6,2.8],[.6,2.8]].forEach(([a,b])=>L.push([at(new THREE.CylinderGeometry(.16,.16,.1,8),(EX0+EX1)/2+a,.3,CZ1+b,Math.PI/2,0,0),[30,30,30]])); for(let i=0;i<3;i++) L.push([at(new THREE.CylinderGeometry(.24,.26,1.2,9),(EX0+EX1)/2-.5+i*.5,1.5,CZ1+2.3),[214,160,52]],[at(new THREE.ConeGeometry(.22,.7,9),(EX0+EX1)/2-.5+i*.5,2.45,CZ1+2.3),[60,66,70]]); } mesh(L); } }

// roof: ventilator mushrooms, hatch over the hoist, guard rail along the front, cable tray to the tower
function roofkit(H){ const {m,bb,mesh,bg,cy,at,THREE,YEL,shade}=H, L=[], y=CH+.18;
  [[-10.6,4.8],[-10.6,7.4],[4.4,-7.4],[-6.4,-7.6]].forEach(([x,z])=>{ L.push([at(new THREE.CylinderGeometry(.35,.35,1.0,10),x,y+.5,z),[170,176,178]],[at(new THREE.CylinderGeometry(.8,.6,.4,12),x,y+1.2,z),[150,156,158]]); });
  bb(L,EX0+.6,EX1-.6,y,y+.5,CZ1-3.6,CZ1-1.0,[110,118,116]); bb(L,EX0+.8,EX1-.8,y+.5,y+.62,CZ1-3.4,CZ1-1.2,[96,104,100]);
  const rail=(a,b)=>{ const n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/1.8)); [.6,1.15].forEach(h=>L.push([bg([a[0],CH+1.0+h,a[1]],[b[0],CH+1.0+h,b[1]],.06,.06,4),YEL])); for(let k=0;k<=n;k++){ const x=a[0]+(b[0]-a[0])*k/n,z=a[1]+(b[1]-a[1])*k/n; L.push([bg([x,CH+1.0,z],[x,CH+2.15,z],.06,.06,4),YEL]); } };
  rail([CX1-.2,CZ0+.3],[CX1-.2,-3.2]); rail([CX1-.2,3.2],[CX1-.2,CZ1-.3]); rail([CX0+.3,CZ1-.2],[EX0-.4,CZ1-.2]); rail([EX1+.4,CZ1-.2],[CX1-.2,CZ1-.2]);
  bb(L,FX1,TX-TR+.2,y,y+.16,-4.6,-4.2,[40,44,46]); mesh(L); }

// turret ring: armoured skirt plates on a raised collar
function ring(H,{burnt=0}={}){ const {m,add,bb,mesh,shade,pick,THREE,at}=H, L=[], n=24, y0=CH+.1;
  add(new THREE.CylinderGeometry(TR-.2,TR-.2,GY0-y0,24),m.dark,TX,(y0+GY0)/2,TZ);
  for(let k=0;k<n;k++){ const t=(k+.5)/n*Math.PI*2; L.push([at(new THREE.BoxGeometry(.3,GY0-y0-.1,2*TR*Math.tan(Math.PI/n)-.08),TX+Math.cos(t)*TR,(y0+GY0)/2,TZ-Math.sin(t)*TR,0,t,0),shade(pick(burnt?SC:PREC),.14)]); }
  mesh(L); }

// gun house: faceted armour, every facet in lapped plates; plated(i,u,v) leaves plates off for the stages
function gunhouse(H,{plated=()=>1,burnt=0}={}){ const {m,frustum,mesh,bb,shade,pick,THREE,trim,add,face}=H, P=a=>a.map(([x,z])=>[x+TX,z+TZ]), B=P(BOT), T=P(TOP), cols=burnt?[[74,74,72],[62,62,60],[88,86,82]]:ARM;
  frustum(B,T,GY0,GY1-.05,burnt?m.rub:m.dark);
  const L=[],c=[TX,0,TZ]; for(let i=0;i<B.length;i++){ const j=(i+1)%B.length,A=[B[i][0],GY0,B[i][1]],Bq=[B[j][0],GY0,B[j][1]],C=[T[j][0],GY1,T[j][1]],D=[T[i][0],GY1,T[i][1]],len=Math.hypot(Bq[0]-A[0],Bq[2]-A[2]),r=[(A[0]+Bq[0])/2-TX,0,(A[2]+Bq[2])/2-TZ];
    plates(H,L,A,Bq,C,D,r,Math.max(1,Math.round(len/1.6)),3,cols,{keep:(u,v)=>plated(i,u,v)}); }
  // roof plates
  { const xs=[-7.0,-5.3,-3.6,-1.9,-.2,1.5],zs=[-3.75,-2.5,-1.25,0,1.25,2.5]; xs.forEach((x,i)=>zs.forEach((z,j)=>{ if(!plated(9,i/xs.length,j/zs.length)) return; if(burnt&&(i+j)%3===0||(i===0||i===5)&&(j===0||j===5)) return; bb(L,TX+x+.05,TX+x+1.65,GY1-.05,GY1+.12,TZ+z+.05,TZ+z+1.25,shade(pick(cols),.12)); })); }
  mesh(L); if(burnt) return;
  // roof: two hatches with periscopes, ventilators, sight hood, lifting eyes
  { const L=[],y=GY1+.12, C=RK(H); for(const s of [-1,1]){ L.push([H.at(new THREE.CylinderGeometry(.75,.85,.4,12),TX-3.2,y+.2,TZ+s*1.7),ARM[1]],[H.at(new THREE.CylinderGeometry(.6,.6,.1,12),TX-3.2,y+.45,TZ+s*1.7),ARD]); bb(L,TX-2.6,TX-2.2,y,y+.7,TZ+s*1.7-.25,TZ+s*1.7+.25,ARD); bb(L,TX-2.2,TX-2.12,y+.35,y+.62,TZ+s*1.7-.2,TZ+s*1.7+.2,[60,110,120]); L.push([H.at(new THREE.CylinderGeometry(.28,.28,.5,10),TX-.6,y+.25,TZ+s*2.4),[150,158,161]],[H.at(new THREE.CylinderGeometry(.6,.45,.28,12),TX-.6,y+.6,TZ+s*2.4),[172,180,182]]); }
    bb(L,TX+.2,TX+1.7,y,y+.75,TZ-2.4,TZ-1.2,ARM[0]); bb(L,TX+1.7,TX+1.8,y+.25,y+.6,TZ-2.2,TZ-1.4,[60,110,120]); [[1,2.5],[1,-2.9],[-5.6,2.2],[-5.6,-2.2]].forEach(([x,z])=>bb(L,TX+x-.12,TX+x+.12,y,y+.3,TZ+z-.04,TZ+z+.04,[60,66,60]));
    // domed sighting cupola in lapped steel segments, and a low sight hood on each shoulder
    for(let k=0;k<12;k++) for(let j=0;j<3;j++) L.push([H.at(new THREE.SphereGeometry(1.15,2,2,k/12*2*Math.PI,2*Math.PI/12*.97,.05+j*.5,.48).scale(1,.85,1),TX-4.9,y+.3,TZ),shade(pick(ARM),.1)]); L.push([H.at(new THREE.CylinderGeometry(1.25,1.35,.34,16),TX-4.9,y+.15,TZ),ARD]); bb(L,TX-3.9,TX-3.7,y+.5,y+.8,TZ-.45,TZ+.45,[40,70,80]);
    for(const s of [-1,1]){ bb(L,TX-4.4,TX-2.6,GY0+2.4,GY0+3.5,TZ+s*4.0-.28,TZ+s*4.0+.28,ARM[0]); bb(L,TX-2.6,TX-2.52,GY0+2.7,GY0+3.2,TZ+s*4.05-.2,TZ+s*4.05+.2,[56,104,116]); }
    // ladder on the near side, louvred ready-round locker behind
    for(let k=0;k<7;k++) bb(L,TX-2.9,TX-2.2,GY0+.3+k*.55,GY0+.4+k*.55,TZ+4.42-k*.07,TZ+4.55-k*.07,ARD); bb(L,TX-8.0,TX-7.1,GY0+.4,GY0+2.6,TZ-2.2,TZ+2.2,ARM[1]); for(let k=0;k<5;k++) bb(L,TX-8.08,TX-8.0,GY0+.7+k*.36,GY0+.86+k*.36,TZ-1.9,TZ+1.9,ARD); mesh(L);
  }
  // thin team band round the gun house and the mantlet shroud
  { const L=[]; for(let i=0;i<B.length;i++){ const j=(i+1)%B.length,t=.82,A=lerp([B[i][0],GY0,B[i][1]],[T[i][0],GY1,T[i][1]],t),Bq=lerp([B[j][0],GY0,B[j][1]],[T[j][0],GY1,T[j][1]],t),len=Math.hypot(Bq[0]-A[0],Bq[2]-A[2]),n=Math.max(1,Math.round(len/1.0)); for(let k=0;k<n;k++){ const p=lerp(A,Bq,(k+.5)/n),g=new THREE.BoxGeometry(len/n-.12,.4,.12),ang=Math.atan2(-(Bq[2]-A[2]),Bq[0]-A[0]),out=[p[0]-TX,0,p[2]-TZ],ol=Math.hypot(out[0],out[2]); g.rotateY(ang); g.translate(p[0]+out[0]/ol*.2,p[1],p[2]+out[2]/ol*.2); L.push(g); } } add(H.merge(L),m.team); }
  // mantlet: armoured frame and a pleated canvas boot the barrel passes through
  { const L=[],[x,y,z]=TRN; bb(L,x-.6,x+.5,y-1.1,y+1.15,z-1.45,z+1.45,ARD); for(let k=0;k<5;k++) L.push([H.at(new THREE.CylinderGeometry(1.0-k*.07,1.12-k*.07,.24,14),x+.55+k*.22,y+k*.012,z,0,0,-Math.PI/2),shade(k%2?[196,190,172]:[222,216,198],.06)]); mesh(L); } }

function barrel(H){ barrelGeo(H,[TRN[0]+1.4,TRN[1],TRN[2]],BEL,0); }
// barrel built in sections along local +X: sleeve, bore evacuator, thinner chase, muzzle brake
function barrelGeo(H,p,el,yaw,{burnt=0,len=BL}={}){ const {group,add,merge,shade,pick,THREE,m,at}=H, g=group(...p); g.rotation.set(0,yaw,el); const L=[],cols=burnt?[[70,70,68],[60,60,58],[80,78,74]]:ARM, dq=burnt?[50,50,48]:ARD, X=(r0,r1,a,b,q,s=16)=>L.push([at(new THREE.CylinderGeometry(r1,r0,b-a,s),(a+b)/2,0,0,0,0,-Math.PI/2),q]);
  // hooped breech half in three steps, long plain chase with thin collars
  const sec=[[0,2.6,.84,.8],[2.6,5.0,.7,.68],[5.0,7.0,.6,.58],[7.0,len-1.9,.52,.46]]; sec.forEach(([a,b,r0,r1],k)=>{ const n=Math.max(1,Math.round((b-a)/1.25)); for(let i=0;i<n;i++){ const s0=a+(b-a)*i/n,s1=a+(b-a)*(i+1)/n,ra=r0+(r1-r0)*i/n,rb=r0+(r1-r0)*(i+1)/n; X(ra,rb,s0+.02,s1-.02,shade(pick(cols),.1)); X(ra+.04,ra+.04,s0-.02,s0+.06,dq); } X(r0+.12,r0+.12,a,a+.28,dq); });
  // naval muzzle: long smooth chase, a soft swell and a dark bore
  const mb=len-1.9; X(.46,.44,mb,mb+.95,shade(cols[0],.05)); X(.44,.62,mb+.95,len-.25,shade(cols[2],.05)); X(.64,.62,len-.25,len,dq); X(.34,.34,len-.03,len+.07,[16,16,16],12);
  if(!burnt){ const T=[at(new THREE.CylinderGeometry(.6,.6,.35,16),8.2,0,0,0,0,-Math.PI/2)]; add(merge(T),m.team,0,0,0,g);
    [-1,1].forEach(o=>{ L.push([at(new THREE.CylinderGeometry(.24,.24,2.9,10),1.45,.95,o*.52,0,0,-Math.PI/2),shade(ARM[2],.05)]); L.push([at(new THREE.CylinderGeometry(.27,.27,.2,10),2.8,.95,o*.52,0,0,-Math.PI/2),dq]); L.push([at(new THREE.BoxGeometry(.4,.5,.4),.2,.75,o*.5),dq]); }); }
  add(merge(L),m.any,0,0,0,g); return g; }

// fire control in a lighthouse: tapering round limestone shaft in courses, iron gallery on corbels, glazed lantern under a slate cap,
// rotating optical rangefinder on top, mast with team band. upto: share of the shaft built, cab 0: lantern still open
function tower(H,{cab=1,burnt=0,upto=1}={}){ const {m,bb,mesh,shade,pick,bg,add,THREE,group,merge,at,GEO,PI}=H, C=RK(H), n=14, R=y=>LR0+(LR1-LR0)*(y-CH)/(LGY-CH), top=burnt?CH+6.2:CH+(LGY-CH)*upto, rows=Math.round((top-CH)/.72), h=(top-CH)/rows, L=[], G=[], cols=burnt?C.burn(C.LIME):C.LIME, w=r=>2*r*Math.tan(PI/n);
  add(new THREE.CylinderGeometry(R(top)-.1,LR0-.1,top-CH-(burnt?1.4:0),n),burnt?m.rub:m.slab,LX,(CH+top-(burnt?1.4:0))/2,LZ);
  const ring=(r,y0,y1,d,q,k=n,wd=1)=>{ for(let i=0;i<k;i++){ const t=(i+.5)/k*2*PI; L.push([at(GEO(d,y1-y0-.02,2*r*Math.tan(PI/k)*wd-.03),LX+Math.cos(t)*(r-d/2+.05),(y0+y1)/2,LZ+Math.sin(t)*(r-d/2+.05),0,-t,0),shade(q,.07)]); } };
  // windows climb round the seen side: [side number, course]
  const wins=burnt||upto<1?[]:[[1,3],[3,6],[0,9],[2,11]].filter(([,j])=>j<rows-1);
  for(let j=0;j<rows;j++){ const y=CH+(j+.5)*h,r=R(y); for(let i=0;i<n;i++){ const t=(i+(j%2)*.5+.25)/n*2*PI; if(burnt&&j>rows-4&&H.R()<(j-rows+4)*.24) continue; L.push([at(GEO(.34,h-.035,w(r)-.035),LX+Math.cos(t)*(r-.1),y,LZ+Math.sin(t)*(r-.1),0,-t,0),shade(pick(cols),.1)]); } }
  ring(LR0+.3,CH,CH+.55,.6,burnt?[120,112,96]:[176,166,146]); if(!burnt) ring(LR0+.14,CH+.55,CH+.85,.4,[226,217,194]);
  wins.forEach(([i,j])=>{ const y=CH+(j+.5)*h,t=(i+.5)/n*2*PI+.04,r=R(y)+.12,p=(d,dy)=>[LX+Math.cos(t)*(r+d),y+dy,LZ+Math.sin(t)*(r+d)]; L.push([at(GEO(.16,1.6,1.05),...p(0,0),0,-t,0),[230,221,199]],[at(GEO(.34,.18,1.25),...p(.05,-.85),0,-t,0),[222,212,188]],[at(GEO(.34,.24,1.25),...p(.05,.88),0,-t,0),[222,212,188]]); G.push([at(GEO(.1,1.25,.68),...p(.08,0),0,-t,0),shade([72,120,132],.2)]); });
  if(burnt){ mesh(L); const Q=[]; Q.push([bg([FX1+.6,CH+.5,FZ1+1],[FX1+6.4,CH+.9,FZ1+3.6],.45,.45,10),[80,80,78]]); bb(Q,FX1+5.8,FX1+7.0,CH+.2,CH+1.4,FZ1+2.8,FZ1+4.2,[70,70,68]); mesh(Q); return; }
  if(upto<1){ mesh(L); return; }
  // corbels, gallery floor, iron rail, team band under the gallery
  ring(LR1+.12,LGY-1.25,LGY-.95,.3,[226,217,194]); ring(LR1+.45,LGY-.45,LGY-.12,.7,[214,203,178],n,.5); ring(LR1+.85,LGY-.12,LGY+.12,1.2,[226,217,194]);
  { const T=[]; for(let i=0;i<n;i++){ const t=(i+.5)/n*2*PI,r=LR1+.17; T.push(at(GEO(.14,.42,2*r*Math.tan(PI/n)-.06),LX+Math.cos(t)*r,LGY-.7,LZ+Math.sin(t)*r,0,-t,0)); } add(merge(T),m.team); }
  for(let i=0;i<n;i++){ const p=(k,y)=>{ const t=(i+k)/n*2*PI; return [LX+Math.cos(t)*(LR1+.78),LGY+.12+y,LZ+Math.sin(t)*(LR1+.78)]; }; for(const y of [.5,1.0]) L.push([bg(p(0,y),p(1,y),.045,.045,4),[46,52,54]]); for(const k of [0,.5]) L.push([bg(p(k,0),p(k,1.0),.045,.045,4),[46,52,54]]); }
  if(!cab){ mesh(L); mesh(G,m.pane); C.roofframe({...RC,wood:0}); const P=[]; for(let i=0;i<6;i++){ const t=i/6*2*PI; P.push([bg([LX+Math.cos(t)*2.2,LGY,LZ+Math.sin(t)*2.2],[LX+Math.cos(t)*2.2,FH+.1,LZ+Math.sin(t)*2.2],.12,.12,4),H.PRIMER[0]]); } mesh(P); return; }
  // lantern: stone sill, panes between iron bars, a frieze
  add(new THREE.CylinderGeometry(2.1,2.1,FH-LGY,n),m.black,LX,(FH+LGY)/2,LZ); ring(2.28,LGY+.12,LGY+.95,.3,[222,212,188]); ring(2.34,FH-.4,FH,.34,[62,76,72]);
  for(let i=0;i<n;i++){ const t=(i+.5)/n*2*PI,u=i/n*2*PI; for(const v of [0,1]) G.push([at(GEO(.08,.88,2*2.2*Math.tan(PI/n)-.1),LX+Math.cos(t)*2.2,LGY+1.42+v*.93,LZ+Math.sin(t)*2.2,0,-t,0),shade(H.R()<.25?[236,196,120]:[84,136,148],.2)]); L.push([bg([LX+Math.cos(u)*2.28,LGY+.9,LZ+Math.sin(u)*2.28],[LX+Math.cos(u)*2.28,FH-.3,LZ+Math.sin(u)*2.28],.06,.06,4),[62,76,72]]); }
  mesh(L); mesh(G,m.pane); C.seamroof(RC);
  // rangefinder: turntable, long horizontal tube with end prisms, sighting heads
  add(new THREE.CylinderGeometry(1.2,1.4,.6,16),m.dark,LX,FH+.9,LZ);
  const g=group(LX,FH+1.1,LZ); g.name='rangefinder'; g.rotation.y=-.85; const Q=[]; Q.push([at(GEO(1.8,1.1,1.6),0,.55,0),ARM[0]]); for(let i=0;i<6;i++) Q.push([at(new THREE.CylinderGeometry(.42,.42,1.25,14),0,.9,-3.6+i*1.3+.65,PI/2,0,0),shade(pick(ARM),.08)]);
  [-1,1].forEach(o=>{ Q.push([at(GEO(.9,1.0,.7),0,.9,o*4.0),ARM[0]],[at(GEO(.2,.5,.5),.55,.95,o*4.0),[30,40,48]]); }); bb(Q,-.9,.9,1.1,1.8,-.6,.6,ARD); add(merge(Q),m.any,0,0,0,g);
  // antenna mast on the gallery with the team band, beacon on top
  { const x=LX-2.25,z=LZ-2.25,M=[]; M.push([bg([x,LGY,z],[x,FH+6.2,z],.12,.08,6),[196,202,206]]); [2,4].forEach(k=>M.push([bg([x-.8,FH+k,z],[x+.8,FH+k,z],.05,.05,4),[60,66,70]])); mesh(M); add(new THREE.CylinderGeometry(.22,.22,1.0,8),m.team,x,FH+3.2,z); add(new THREE.SphereGeometry(.22,8,6),m.lamp,x,FH+6.3,z); } }

// shell davit over the roof hatch: yellow post and jib, hoist block, chain
function davit(H){ const {bb,bg,mesh,YEL}=H, L=[], x=(EX0+EX1)/2, z=CZ1-1.0, y=CH+.18; bb(L,x-.3,x+.3,y,y+.4,z-.3,z+.3,[150,148,142]); L.push([bg([x,y,z],[x,y+4.2,z],.16,.14,8),YEL],[bg([x,y+4.1,z],[x,y+4.1,z+3.5],.12,.12,6),YEL],[bg([x,y+2.6,z],[x,y+4.0,z+1.8],.07,.07,4),YEL]); bb(L,x-.2,x+.2,y+3.4,y+3.9,z+3.05,z+3.55,[60,66,70]); L.push([bg([x,y+3.4,z+3.3],[x,3.3,z+3.3],.03,.03,4),[40,40,40]]); bb(L,x-.25,x+.25,2.8,3.3,z+3.05,z+3.55,[60,66,70]); mesh(L); }
}
