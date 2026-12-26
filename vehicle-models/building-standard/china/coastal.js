// Chinese coastal battery (cn-coastal), 3 × 3 tiles: the same plan as `coastal`. Kept: the concrete casemate buried in earth on its flanks and back,
// the heavy naval gun house on its roof with the long guns run out toward +X, the magazine entrance through the near berm with shells and davit,
// and the fire-control tower with the turning rangefinder at the back (same named parts `gun` and `rangefinder`, same motion).
// Chinese: a twin 130 mm coastal mount (two long barrels with slotted round brakes, blunt green gun house with rangefinder ears) instead of the
// single grey gun; khaki casemate with green and brown paint and a sandbag parapet; the magazine entrance is a grey brick front with olive doors
// under a small tiled hood and the board 弹药库 (ammunition store); the tower is grey brick with a low green tiled eave round its flat top.
{
// ---------- Chinese field-works parts shared by the four gun and missile sites ----------
const KH=[[128,127,102],[136,135,109],[119,119,95],[142,140,116]], CG=[[86,97,65],[79,90,59],[93,104,71]], CB=[[121,105,78],[113,97,71],[129,112,84]], BAGQ=[[160,148,108],[148,138,100],[138,130,92],[168,156,118]], BAGB=[[84,76,62],[70,64,54],[96,88,72]];
// painted concrete: khaki with broad patches of green and brown, decided by where the panel is
const camo=(H,x,y,z,v=.14)=>{ const s=Math.sin(x*.46+z*.33+1.3)+Math.sin(z*.52-x*.21+y*.45)+.6*Math.sin((x+z)*.95+y*.8); return H.shade(H.pick(s>.95?CG:s<-1.2?CB:KH),v); };
const bag=(H,L,x,y,z,t,burnt)=>L.push([H.at(new H.THREE.SphereGeometry(.52,7,5).scale(1.02,.54,.72),x,y+.24,z,0,t,0),H.shade(H.pick(burnt?BAGB:BAGQ),.28)]);
// a wall of sandbags from a to b ([x,z]) standing on height y
const bagline=(H,L,a,b,y,{rows=1,burnt=0,miss=0}={})=>{ const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz),n=Math.max(1,Math.round(l/.96)),t=-Math.atan2(dz,dx); for(let j=0;j<rows;j++) for(let i=0;i<n-j%2;i++){ if(miss&&H.R()<miss) continue; const f=(i+.5+(j%2)*.5)/n; bag(H,L,a[0]+dx*f,y+j*.42,a[1]+dz*f,t+H.J(.08),burnt); } };
// panels on a wall plane, coloured by camo
const cskin=(H,F,s0,s1,y0,y1,{tw=2.3,th=1.5,holes=[],top=null,col=null}={})=>{ const L=[],n=Math.max(1,Math.round((s1-s0)/tw)),w=(s1-s0)/n,k=Math.max(1,Math.round((y1-y0)/th)),h=(y1-y0)/k;
  for(let j=0;j<k;j++) for(let i=0;i<=n;i++){ const a=Math.max(s0,s0+(i-(j%2)*.5)*w),b=Math.min(s1,s0+(i+1-(j%2)*.5)*w); if(b-a<.15) continue; const c=y0+j*h,d=top?Math.min(c+h,top((a+b)/2)):c+h; if(d-c<.1) continue; const m=(a+b)/2,q=col?col():F.ax==='x'?camo(H,F.p,(c+d)/2,m):camo(H,m,(c+d)/2,F.p),o=.13+H.R()*.05;
    let P=[[a,b,c,d]]; for(const [p,r,u,v] of holes) P=P.flatMap(([A,B,C,D])=>p>=B||r<=A||u>=D||v<=C?[[A,B,C,D]]:[[A,Math.max(A,p),C,D],[Math.min(B,r),B,C,D],[Math.max(A,p),Math.min(B,r),C,Math.max(C,u)],[Math.max(A,p),Math.min(B,r),Math.min(D,v),D]]).filter(([A,B,C,D])=>B-A>.1&&D-C>.1);
    P.forEach(([A,B,C,D])=>F.bb(L,A+.04,B-.04,C+.04,D-.01,.02,o,q)); } H.mesh(L); };
// ---------- shared by every state, so nothing shifts between them (metres) ----------
const CX0=-14.2, CX1=8.6, CZ0=-9.6, CZ1=9.6, CH=6.4;            // casemate box and roof height
const BW=5.8, GX=1.9, GH=CH-1.9;                                  // berm width; front glacis run and height
const SL=[[-7.2,-1.2],[1.2,7.2]], SY=[GH+.6,GH+1.35];              // observation slits in the strip above the glacis
const EX0=-4.6, EX1=2.4;                                          // magazine entrance cut in the +Z berm
const TX=-4.6, TZ=0, TR=5.3;                                      // gun house centre and turret ring radius
const GY0=CH+.9, GY1=GY0+3.9;                                     // gun house: underside, roof
const TRN=[TX+5.3,GY0+1.6,TZ];                                   // trunnion / mantlet point
const BL=15.4, BEL=.07;                                           // barrel length and elevation
const FX0=-13.4, FX1=-8.6, FZ0=-9.0, FZ1=-4.2, FH=CH+11.0;        // fire-control tower on the back corner
const BOT=[[4.6,-3.0],[4.6,3.0],[3.0,4.0],[-4.4,4.0],[-6.2,2.5],[-6.2,-2.5],[-4.4,-4.0],[3.0,-4.0]].map(([x,z])=>[x*1.18,z*1.12]);
const TOP=[[3.5,-2.3],[3.5,2.3],[2.3,3.2],[-4.1,3.2],[-5.7,2.0],[-5.7,-2.0],[-4.1,-3.2],[2.3,-3.2]].map(([x,z])=>[x*1.18,z*1.12]);
const ARM=[[100,115,75],[92,106,68],[107,122,81],[96,110,71]], ARMD=[[68,79,52],[61,71,46]];   // olive armour plates
const PREC=[[148,145,124],[156,153,132],[140,137,117],[163,160,140]];
const GZ=.98;                                                     // half distance between the two barrels
// the one tiled roof, shared by all states: a low eave round the flat top of the fire-control tower
const roofs=C=>({ cab:{x0:FX0-.4,x1:FX1+.4,z0:FZ0-.4,z1:FZ1+.4,y:FH,h:.7,run:1.0,over:.55,lift:.25,flare:.05,kind:'skirt',cols:C.GREEN_TILE,tw:.7,th:.65,rs:.55} });
const FR=FH+.7;                                                   // flat tower top inside the eave
const DK=[52,60,66], LT=[255,226,160], W=[214,220,222];
const SC=[[132,128,120],[116,112,106],[146,140,132],[104,100,96]];
const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt),bar:F.bar});

registerBuilding({ id:'cn-coastal', name:'Chinese Coastal Battery', role:'Bombards naval targets · 3 × 3 tiles', dist:88, ty:9, seed:242,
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
  { const P=[]; rounds(P,EX0+1.4,CZ1+3.6); rounds(P,EX0+3.6,CZ1+3.8); drum(P,EX1+.9,CZ1+4.2,ARM[0]); drum(P,EX1+.9,CZ1+3.0,ARM[1]); mesh(P); }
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
  steelframe(FX0+.3,FX1-.3,FZ0+.3,FZ1-.3,FH-3.2,{nx:1,nz:1,floors:6,cols:PRIMER}); { const C=CN(H); [[face('x',FX1),FZ0,FZ1],[face('z',FZ1),FX0,FX1],[flip(face('x',FX0)),FZ0,FZ1],[flip(face('z',FZ0)),FX0,FX1]].forEach(([F,a,b],k)=>{ F.p>FX0&&F.p!==FZ0?F.bx(a,b,CH-.2,CH+2,-.35,0,m.black):F.bx(a,b,CH-.2,CH+2,0,.35,m.black); C.brick(F,a,b,CH-.2,CH+3.2,{len:1.1,h:.5,top:s=>CH+2.1+1.1*Math.round(.5+.5*Math.sin(s*1.3+k))}); }); } { const L2=[]; [[FX0,FZ0],[FX1,FZ0],[FX0,FZ1],[FX1,FZ1]].forEach(([x,z])=>bb(L2,x-.2,x+.2,CH-.2,CH,z-.2,z+.2,[150,148,142])); mesh(L2); }
  scaffold(face('x',CX1),CZ0+.4,CZ1-.4,low+.4); scaffold(face('z',CZ1),EX1-.6,CX1-.6,low+.4);
  siteboard(CX1+2.6,-6,0);
},

// 3: casemate finished, earth placed on the back and far flank, near berm half built; gun house half plated, barrel waiting on the roof
build3(H){
  const {m,mesh,bb,bx,bg,shade,pick,face,skin,siteboard,scaffold,PRIMER}=H;
  casemate(H); berms(H,{near:.5}); entrance(H,{doors:0}); roofkit(H); ring(H);
  gunhouse(H,{plated:(i,u,v)=>i>=3&&i<=6||v<.5});
  { const L=[]; [[2.0,4.6],[6.0,4.6]].forEach(([x,z])=>{ bb(L,x-.3,x+.3,CH+.12,CH+1.72,z-1.7,z+1.7,[176,130,80]); }); mesh(L); for(const z of [3.7,5.5]) barrelGeo(H,[.6,CH+2.3,z],0,0,{len:BL-3.4}); }
  tower(H,{cab:0}); scaffold(face('x',FX1),FZ0,FZ1,FH-CH-1.5,.35);
  siteboard(CX1+1.4,-6,0);
},

// 1: hit: the gun house torn open and burnt, barrel dropped onto the glacis, tower top blown off, roof cracked and scorched
destroyed1(H){
  const {m,mesh,bb,bx,bg,shade,pick,face,broken,rubble,scorch,trim,BURNT}=H;
  scorch(CX0-1,CX1+5,CZ0-2,CZ1+4); casemate(H,{burnt:1}); berms(H,{burnt:1}); entrance(H,{burnt:1}); ring(H,{burnt:1});
  gunhouse(H,{burnt:1,plated:(i,u,v)=>i===9?(u+v)%.5<.22:v<.4||(i>=3&&i<=6&&v<.7)||(i===7&&u>.5)});
  barrelGeo(H,[TRN[0]-.4,TRN[1]-.4,TRN[2]+.3],-.14,.16,{burnt:1,len:BL-1}); barrelGeo(H,[TRN[0]-.4,TRN[1]+.1,TRN[2]-1.2],.03,-.05,{burnt:1,len:BL-5.4});
  tower(H,{burnt:1}); { const C=CN(H); C.tilefall(FX0+.5,FX1+3,FZ0+.5,FZ1+3,30,C.GREEN_TILE,.5); H.root.children[H.root.children.length-1].position.y+=CH; C.tilefall(EX0,EX1,CZ1+.6,CZ1+4,14,C.GREEN_TILE); }
  rubble(CX1+GX-.2,CX1+GX+4.2,-8,8,1.3,90,{ember:.08});
  // debris and soot on the roof: torn plates, slab pieces, scorch round the gun house, embers
  { const {at,THREE,R,J}=H, L=[],S=[],E=[]; for(let i=0;i<34;i++){ const r=2+R()*22; S.push([at(new THREE.CylinderGeometry(r*.12+.6,r*.12+.6,.04,7),Math.max(CX0+1.5,Math.min(CX1-1.5,TX+J(16))),CH+.2+i*.0005,Math.max(CZ0+1.5,Math.min(CZ1-1.5,TZ+J(15)))),shade([42,38,32],.4)]); }
    for(let i=0;i<70;i++){ const x=CX0+1+R()*(CX1-CX0-2),z=CZ0+1+R()*(CZ1-CZ0-2); if(Math.hypot(x-TX,z-TZ)<TR+.3) continue; const k=R(); L.push([at(k<.6?new THREE.BoxGeometry(.5+R()*1.3,.2+R()*.3,.4+R()*1.0):new THREE.BoxGeometry(1.4+R()*1.4,.12,.5),x,CH+.35+R()*.3,z,J(.5),R()*3,J(.5)),k<.6?shade(pick(SC),.3):shade([90,94,92],.3)]); if(R()<.12) E.push([at(new THREE.BoxGeometry(.4,.12,.3),x,CH+.6,z),[255,122,32]]); }
    [[0,2.2,.7],[1.6,-1.4,-.6],[-2.4,2.8,.9]].forEach(([dx,dz,t])=>L.push([at(new THREE.BoxGeometry(1.6,.14,1.2),TX+dx,GY1+.5,TZ+dz,t,R()*3,.5),[80,82,80]]));
    mesh(S); mesh(L); if(E.length) mesh(E,m.sign); }
  trim(face('x',CX1),CZ0+.4,CZ0+6,CH-.9,.45);
},

// 2: low heap: the casemate caved in under its earth, the barrel lying across the rubble, the ring and a stub of the tower
destroyed2(H){
  const {m,mesh,bb,bx,bg,shade,pick,face,broken,rubble,scorch,BURNT}=H;
  scorch(CX0-1,CX1+5,CZ0-2,CZ1+4); berms(H,{burnt:1,low:1});
  bx(CX0,CX1,0,.8,CZ0,CZ1,m.rub); [[face('x',CX1),CZ0,CZ1],[face('z',CZ1),CX0,CX1],[flip(face('x',CX0)),CZ0,CZ1],[flip(face('z',CZ0)),CX0,CX1]].forEach(([F,a,b])=>broken(F,a,b,s=>1.6+Math.sin(s*.9)*.7,{t:.8,cols:SC}));
  rubble(CX0+.5,CX1-.5,CZ0+.5,CZ1-.5,2.1,260,{ember:.03});
  { const L=[]; for(let k=0;k<12;k++){ const t=k/12*Math.PI*2; bb(L,TX+Math.cos(t)*TR-.5,TX+Math.cos(t)*TR+.5,1.4,2.2+(k%3)*.4,TZ+Math.sin(t)*TR-.5,TZ+Math.sin(t)*TR+.5,[70,74,74]); } mesh(L); }
  barrelGeo(H,[TX+1,2.2,TZ-1.2],-.04,.35,{burnt:1,len:BL-2}); barrelGeo(H,[TX-1.5,1.9,TZ+3.6],.03,-.16,{burnt:1,len:BL-5});
  { const L=[]; bb(L,FX0,FX1,0,3.2,FZ0,FZ1,[96,92,88]); mesh(L); broken(face("x",FX1),FZ0,FZ1,s=>3.0+(s-FZ0)*.22,{t:.4}); CN(H).tilefall(FX0-.4,FX1+4,FZ0,FZ1+3,30,CN(H).GREEN_TILE,1.8); }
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
  plate4(H.THREE,L,[P(u0,v0),P(u1,v0),P(u1,v1),P(u0,v1)],r,off+H.R()*.04,typeof cols==='function'?cols(P((u0+u1)/2,(v0+v1)/2)):H.shade(H.pick(cols),.12)); } } }

// the casemate walls: precast panels over a solid core; shell leaves the core out (build stage)
// sloped front glacis: solid wedge clad in precast plates, sides closed with panels
function glacis(H,cols){ const {m,extrude,root,skin,face}=H, L=[]; const g=extrude([[CX1-.2,0],[CX1+GX,0],[CX1+GX,.3],[CX1-.2,GH+.1]],CZ1-CZ0,m.slab,(CZ0+CZ1)/2,root,0);
  plates(H,L,[CX1+GX,.3,CZ0],[CX1+GX,.3,CZ1],[CX1,GH,CZ1],[CX1,GH,CZ0],[1,.5,0],Math.round((CZ1-CZ0)/2.3),3,cols===PREC?q=>camo(H,...q):cols,{off:.12}); H.mesh(L);
  (cols===PREC?(...a)=>cskin(H,...a):skin)(face('z',CZ1),CX1,CX1+GX-.05,.05,GH,{tw:.95,th:1.5,cols,mt:m.any,top:x=>.3+(GH-.3)*(1-(x-CX1)/GX)});
  const K=[]; for(let i=0;i<Math.round((CZ1-CZ0)/2.3);i++){ const z0=CZ0+i*(CZ1-CZ0)/Math.round((CZ1-CZ0)/2.3); H.bb(K,CX1+GX-.05,CX1+GX+.3,0,.4,z0+.04,z0+(CZ1-CZ0)/Math.round((CZ1-CZ0)/2.3)-.04,[150,148,140]); } H.mesh(K); }
function walls(H,{top=CH,shell=0,cols=PREC}={}){ const {m,bx,skin,face}=H, P={tw:2.3,th:1.5,cols,mt:m.any}, sk=cols===PREC?(...a)=>cskin(H,...a):skin;
  if(!shell) bx(CX0,CX1,0,top,CZ0,CZ1,m.slab); else [[CX0,CX0+.9,CZ0,CZ1],[CX1-.9,CX1,CZ0,CZ1],[CX0,CX1,CZ0,CZ0+.9],[CX0,CX1,CZ1-.9,CZ1]].forEach(([a,b,c,d])=>bx(a,b,.5,top,c,d,m.slab));
  sk(face('x',CX1),CZ0+.1,CZ1-.1,shell?.05:GH,top,{...P,holes:shell?[]:SL.map(([a,b])=>[a,b,SY[0],SY[1]])}); if(!shell) glacis(H,cols); sk(face('z',CZ1),CX0+.1,CX1-.1,.05,top,{...P,holes:shell?[]:[[EX0+.6,EX1-.6,0,4.4]]}); sk(flip(face('x',CX0)),CZ0+.1,CZ1-.1,.05,top,P); sk(flip(face('z',CZ0)),CX0+.1,CX1-.1,.05,top,P); }

// casemate: walls, a heavy roof slab with a chamfered edge, observation slits with steel visors, front door, ladder, lamps
function casemate(H,{burnt=0}={}){ const {m,bx,bb,mesh,shade,pick,face,skin,trim,glaze,pdoor,hazard,YEL,STEEL}=H, F=face('x',CX1), Z=face('z',CZ1);
  walls(H,{cols:burnt?SC:PREC});
  // roof slab: thick edge beam in precast lengths, chamfered top course
  { const L=[],e=(F,a,b)=>{ const n=Math.round((b-a)/2.3); for(let i=0;i<n;i++){ const s0=a+i*(b-a)/n+.04,s1=a+(i+1)*(b-a)/n-.04,q=shade(pick(burnt?SC:PREC),.1); if(burnt&&H.R()<.3) continue; F.bb(L,s0,s1,CH,CH+.7,-.4,.45,q); F.bb(L,s0,s1,CH+.7,CH+1.0,-.6,.05,q); } };
    e(F,CZ0-.45,CZ1+.45); e(Z,CX0-.45,CX1+.45); e(flip(face('x',CX0)),CZ0-.45,CZ1+.45); e(flip(face('z',CZ0)),CX0-.45,CX1+.45); F.bb(L,CZ0,CZ1,0,.35,0,.4,[124,122,106]); Z.bb(L,CX0,CX1,0,.35,0,.4,[124,122,106]); mesh(L); }
  // roof deck: precast slabs
  { const L=[],n=Math.round((CX1-CX0)/2.3),k=Math.round((CZ1-CZ0)/2.3),w=(CX1-CX0)/n,d=(CZ1-CZ0)/k; bx(CX0+.1,CX1-.1,CH-.05,CH+.05,CZ0+.1,CZ1-.1,m.black); for(let i=0;i<n;i++) for(let j=0;j<k;j++){ const x0=CX0+i*w,z0=CZ0+j*d; if(Math.hypot(x0+w/2-TX,z0+d/2-TZ)<TR-.6&&!burnt) continue; bb(L,x0+.06,x0+w-.06,CH,CH+.18+H.R()*.03,z0+.06,z0+d-.06,shade(pick(burnt?SC:PREC),.12)); } mesh(L); }
  if(burnt){ SL.forEach(([a,b])=>F.bx(a,b,SY[0],SY[1],-.4,.02,m.black)); return; }
  // observation slits: dark glass behind a projecting steel visor and sill
  SL.forEach(([a,b])=>{ glaze(F,a,b,SY[0],SY[1],5,1,{warm:.2}); const L=[]; F.bb(L,a-.4,b+.4,SY[1],SY[1]+.3,0,1.1,[84,97,62]); for(let i=0;i<5;i++) F.bb(L,a+i*(b-a)/5+.05,a+i*(b-a)/5+.2,SY[1]+.05,SY[1]+.25,1.0,1.15,[58,68,44]); mesh(L); });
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
  [EX0-.3,EX1+.3].forEach((x,k)=>{ const L=[]; for(let s=0;s<4;s++){ const z0=CZ1+s*1.1,h=CH+.4-s*1.55; if(burnt) for(let y=0;y<h;y+=1.5) bb(L,x-.3,x+.3,y+.03,Math.min(h,y+1.5),z0+.03,z0+1.07,shade(pick(cols),.16)); else { for(let y=0,r=0;y<h-.05;y+=.5,r++) for(let c=0;c<2;c++) bb(L,x-.3+(r%2)*.02,x+.3-(r%2)*.02,y+.02,Math.min(h,y+.48),z0+c*.55+.02,z0+(c+1)*.55-.02,shade([118,122,121],.3)); bb(L,x-.24,x+.24,0,h,z0,z0+1.1,[60,62,60]); } bb(L,x-.38,x+.38,h,h+.2,z0,z0+1.1,burnt?[100,96,92]:shade([150,147,126],.1)); } mesh(L); });
  // portal frame round the door
  { const L=[]; Z.bb(L,EX0-.2,EX1+.2,4.6,5.6,0,burnt?.8:.45,shade(pick(cols),.1)); Z.bb(L,EX0-.2,EX0+.4,0,4.6,0,.8,shade(pick(cols),.1)); Z.bb(L,EX1-.4,EX1+.2,0,4.6,0,.8,shade(pick(cols),.1)); mesh(L); }
  Z.bx(EX0+.4,EX1-.4,0,4.6,-.5,.02,m.black);
  // small tiled hood over the doors on two brackets, with the board above the eave
  if(!burnt){ const C=CN(H); C.pent(Z,EX0+.1,EX1-.1,4.35,1.75,{h:.6,cols:C.GREEN_TILE,tw:.7,th:.6,lift:.22,band:0}); C.hsign(face('z',CZ1+.42),(EX0+EX1)/2,CH+.3,'弹药库',{size:.0+1.05,q:[238,226,196]}); }
  if(doors&&!burnt){ const L=[],OD=[[92,106,68],[85,98,62],[99,113,74]],s0=EX0+.4,s1=(EX0+EX1)/2+.6; Z.bb(L,s0,s1,.05,4.5,.1,.4,OD[0]); for(let i=0;i<8;i++) Z.bb(L,s0+.1,s1-.1,.2+i*.54,.2+i*.54+.36,.4,.56,shade(pick(OD),.15)); Z.bb(L,s1-.2,s1-.05,.05,4.5,.4,.6,[60,64,66]); Z.bb(L,EX0+.4,EX1-.4,4.5,4.75,.1,.9,[70,82,54]); mesh(L); hazard(Z,EX0-.2,EX0+.2,0,4.5,.8,1.0,1); hazard(Z,EX1-.2,EX1+.2,0,4.5,.8,1.0,1); }
  if(burnt){ const L=[]; Z.bb(L,EX0+.2,EX0+3.6,0,.5,1.2,4.4,[70,74,72]); mesh(L); }
  // apron slab and trolley rails out of the door
  { const L=[]; bb(L,EX0,EX1,0,.14,CZ1,CZ1+BW+.6,[150,148,142]); [-.7,.7].forEach(o=>bb(L,(EX0+EX1)/2+o-.07,(EX0+EX1)/2+o+.07,.14,.24,CZ1-.2,CZ1+BW+.4,[90,94,96])); if(!burnt){ bb(L,(EX0+EX1)/2-.8,(EX0+EX1)/2+.8,.24,.9,CZ1+1.6,CZ1+3.0,[96,104,84]); [[-.6,1.8],[.6,1.8],[-.6,2.8],[.6,2.8]].forEach(([a,b])=>L.push([at(new THREE.CylinderGeometry(.16,.16,.1,8),(EX0+EX1)/2+a,.3,CZ1+b,Math.PI/2,0,0),[30,30,30]])); for(let i=0;i<3;i++) L.push([at(new THREE.CylinderGeometry(.24,.26,1.2,9),(EX0+EX1)/2-.5+i*.5,1.5,CZ1+2.3),[214,160,52]],[at(new THREE.ConeGeometry(.22,.7,9),(EX0+EX1)/2-.5+i*.5,2.45,CZ1+2.3),[60,66,70]]); } mesh(L); } }

// roof: ventilator mushrooms, hatch over the hoist, guard rail along the front, cable tray to the tower
function roofkit(H){ const {m,bb,mesh,bg,cy,at,THREE,YEL,shade}=H, L=[], y=CH+.18;
  [[-10.6,4.8],[-10.6,7.4],[4.4,-7.4],[-6.4,-7.6]].forEach(([x,z])=>{ L.push([at(new THREE.CylinderGeometry(.35,.35,1.0,10),x,y+.5,z),[112,122,92]],[at(new THREE.CylinderGeometry(.8,.6,.4,12),x,y+1.2,z),[96,108,75]]); });
  bb(L,EX0+.6,EX1-.6,y,y+.5,CZ1-3.6,CZ1-1.0,[90,104,66]); bb(L,EX0+.8,EX1-.8,y+.5,y+.62,CZ1-3.4,CZ1-1.2,[76,88,55]);
  // sandbag parapet along the front and near edges, a single row round the far side
  const S=[]; bagline(H,S,[CX1-.35,CZ0+.4],[CX1-.35,CZ1-.4],CH+.98,{rows:2}); bagline(H,S,[CX0+.4,CZ1-.35],[EX0-.6,CZ1-.35],CH+.98,{rows:2}); bagline(H,S,[EX1+.6,CZ1-.35],[CX1-.9,CZ1-.35],CH+.98,{rows:2}); bagline(H,S,[FX1+1,CZ0+.35],[CX1-.9,CZ0+.35],CH+.98,{rows:2}); bagline(H,S,[CX0+.35,FZ1+1],[CX0+.35,CZ1-.9],CH+.98,{rows:1}); mesh(S);
  bb(L,FX1,TX-TR+.2,y,y+.16,-4.6,-4.2,[40,44,46]); mesh(L); }

// turret ring: armoured skirt plates on a raised collar
function ring(H,{burnt=0}={}){ const {m,add,bb,mesh,shade,pick,THREE,at}=H, L=[], n=24, y0=CH+.1;
  add(new THREE.CylinderGeometry(TR-.2,TR-.2,GY0-y0,24),m.dark,TX,(y0+GY0)/2,TZ);
  for(let k=0;k<n;k++){ const t=(k+.5)/n*Math.PI*2; L.push([at(new THREE.BoxGeometry(.3,GY0-y0-.1,2*TR*Math.tan(Math.PI/n)-.08),TX+Math.cos(t)*TR,(y0+GY0)/2,TZ-Math.sin(t)*TR,0,t,0),shade(pick(burnt?SC:PREC),.14)]); }
  mesh(L); }

// gun house: faceted armour, every facet in lapped plates; plated(i,u,v) leaves plates off for the stages
function gunhouse(H,{plated=()=>1,burnt=0}={}){ const {m,frustum,mesh,bb,shade,pick,THREE,trim,add}=H, P=a=>a.map(([x,z])=>[x+TX,z+TZ]), B=P(BOT), T=P(TOP), cols=burnt?[[74,74,64],[62,62,54],[88,86,74]]:ARM, paint=burnt?cols:q=>{ const s=Math.sin((q[0]-TX)*.9+q[1]*1.1+q[2]*.7)+Math.sin(q[2]*1.05-(q[0]-TX)*.4+1.1); return shade(pick(s>1.05?CB:s<-1.1?ARMD:ARM),.12); };
  frustum(B,T,GY0,GY1-.05,burnt?m.rub:m.dark);
  const L=[],c=[TX,0,TZ]; for(let i=0;i<B.length;i++){ const j=(i+1)%B.length,A=[B[i][0],GY0,B[i][1]],Bq=[B[j][0],GY0,B[j][1]],C=[T[j][0],GY1,T[j][1]],D=[T[i][0],GY1,T[i][1]],len=Math.hypot(Bq[0]-A[0],Bq[2]-A[2]),r=[(A[0]+Bq[0])/2-TX,0,(A[2]+Bq[2])/2-TZ];
    plates(H,L,A,Bq,C,D,r,Math.max(1,Math.round(len/1.6)),3,paint,{keep:(u,v)=>plated(i,u,v)}); }
  // roof plates
  { const V=k=>[T[k][0],GY1-.04,T[k][1]]; [[7,2,1,0,4,1],[6,3,2,7,4,5],[5,4,3,6,4,1]].forEach(([a,b,c,d,nu,nv],k)=>plates(H,L,V(a),V(b),V(c),V(d),[0,1,0],nu,nv,burnt?cols:q=>shade(pick(Math.sin(q[0]*1.1+q[2]*.8)>.75?CB:ARM),.12),{off:.12,keep:(u,v)=>plated(9,(k+v)/3,u)&&!(burnt&&(Math.round(u*4)+Math.round(v*5)+k)%3===0)})); }
  mesh(L); if(burnt) return;
  // hatches, periscopes, sight hoods, lifting eyes, and the gunlayer's sight box on the near side
  { const L=[],y=GY1+.12,o=()=>shade(pick(ARMD),.1),g=()=>shade(pick(ARM),.1),cyl=(r0,r1,h,x,yy,z,q,s=12)=>L.push([H.at(new THREE.CylinderGeometry(r1,r0,h,s),x,yy+h/2,z),q]);
    // crew hatches with periscopes, layer's sight hood, vents, lifting eyes
    for(const s of [-1,1]){ bb(L,TX-1.7,TX-.4,y,y+.25,TZ+s*1.7-.65,TZ+s*1.7+.65,o()); bb(L,TX-1.6,TX-.5,y+.25,y+.33,TZ+s*1.7-.55,TZ+s*1.7+.55,g()); bb(L,TX-.3,TX+.1,y,y+.45,TZ+s*1.7-.25,TZ+s*1.7+.25,o()); cyl(.32,.32,.45,TX+1.4,y,TZ+s*2.2,o()); cyl(.5,.42,.2,TX+1.4,y+.45,TZ+s*2.2,g()); }
    [[1.9,1.2],[1.9,-1.2],[-4.6,2.4],[-4.6,-2.4]].forEach(([x,z])=>bb(L,TX+x-.12,TX+x+.12,y,y+.3,TZ+z-.04,TZ+z+.04,[54,60,44]));
    // optical rangefinder across the back of the roof, its armoured ends standing out over both sides
    bb(L,TX-4.3,TX-3.1,y,y+.7,TZ-1.5,TZ+1.5,g()); bb(L,TX-4.2,TX-3.2,y+.7,y+.8,TZ-1.4,TZ+1.4,o()); for(let i=0;i<8;i++) L.push([H.at(new THREE.CylinderGeometry(.36,.36,1.06,12),TX-3.7,y+.5,TZ-3.85+i*1.1,Math.PI/2),i===0||i===7?o():g()]); for(const s of [-1,1]){ bb(L,TX-4.2,TX-3.2,y-.05,y+1.0,TZ+s*4.25-.4,TZ+s*4.25+.4,g()); bb(L,TX-3.2,TX-3.12,y+.25,y+.75,TZ+s*4.25-.25,TZ+s*4.25+.25,[44,62,66]); bb(L,TX-4.0,TX-3.4,y-.35,y,TZ+s*3.7-.5,TZ+s*3.7+.5,o()); }
    // small round tracking radar on a pedestal in the middle
    cyl(.6,.5,.7,TX-2.3,y,TZ,o()); L.push([H.at(new THREE.CylinderGeometry(.85,.55,.7,16),TX-2.15,y+1.35,TZ,0,0,-Math.PI/2),g()],[H.at(new THREE.CylinderGeometry(.74,.74,.06,16),TX-1.78,y+1.35,TZ,0,0,-Math.PI/2),[204,202,184]],[H.at(new THREE.CylinderGeometry(.3,.3,.08,12),TX-1.74,y+1.35,TZ,0,0,-Math.PI/2),[150,148,132]]);
    // plates and grab rails on the back and sides
    mesh(L); }
  // thin team band round the gun house and the mantlet shroud
  { const L=[]; for(let i=0;i<B.length;i++){ const j=(i+1)%B.length,t=.82,A=lerp([B[i][0],GY0,B[i][1]],[T[i][0],GY1,T[i][1]],t),Bq=lerp([B[j][0],GY0,B[j][1]],[T[j][0],GY1,T[j][1]],t),len=Math.hypot(Bq[0]-A[0],Bq[2]-A[2]),n=Math.max(1,Math.round(len/1.0)); for(let k=0;k<n;k++){ const p=lerp(A,Bq,(k+.5)/n),g=new THREE.BoxGeometry(len/n-.12,.4,.12),ang=Math.atan2(-(Bq[2]-A[2]),Bq[0]-A[0]),out=[p[0]-TX,0,p[2]-TZ],ol=Math.hypot(out[0],out[2]); g.rotateY(ang); g.translate(p[0]+out[0]/ol*.2,p[1],p[2]+out[2]/ol*.2); L.push(g); } } add(H.merge(L),m.team); }
  // mantlet: armoured box with a sloped shroud the barrel passes through
  { const L=[],[x,y,z]=TRN; bb(L,x-.7,x+.35,y-1.05,y+1.1,z-2.0,z+2.0,shade(pick(ARMD),.08)); for(const o of [-GZ,GZ]){ bb(L,x+.35,x+.85,y-.85,y+.85,z+o-.82,z+o+.82,shade(pick(ARM),.08)); bb(L,x+.85,x+1.4,y-.68,y+.68,z+o-.68,z+o+.68,shade(pick(ARMD),.08)); for(let i=0;i<4;i++) bb(L,x+.83,x+.9,y+(i<2?-.76:.68),y+(i<2?-.68:.76),z+o+(i%2?.6:-.7),z+o+(i%2?.7:-.6),[50,56,40]); } mesh(L); } }

function barrel(H){ for(const o of [-GZ,GZ]) barrelGeo(H,[TRN[0]+1.4,TRN[1],TRN[2]+o],BEL,0); }
// one barrel in sections along local +X: recoil sleeve with collars, stepped tube, slotted round muzzle brake; same length as the original gun
function barrelGeo(H,p,el,yaw,{burnt=0,len=BL}={}){ const {group,add,merge,shade,pick,THREE,m,at}=H, g=group(...p); g.rotation.set(0,yaw,el); const L=[],cols=burnt?[[70,70,62],[60,60,52],[80,78,68]]:ARM, dk=()=>burnt?[50,50,46]:shade(pick(ARMD),.1), X=(r0,r1,a,b,q,s=16)=>L.push([at(new THREE.CylinderGeometry(r1,r0,b-a,s),(a+b)/2,0,0,0,0,-Math.PI/2),q]);
  const mb=len-1.7; [[-.1,2.6,.64,.62],[2.6,5.2,.54,.5],[5.2,9.2,.47,.43],[9.2,mb,.42,.37]].forEach(([a,b,r0,r1])=>{ const n=Math.max(1,Math.round((b-a)/1.5)); for(let i=0;i<n;i++){ const s0=a+(b-a)*i/n,s1=a+(b-a)*(i+1)/n,ra=r0+(r1-r0)*i/n,rb=r0+(r1-r0)*(i+1)/n; X(ra,rb,s0+.03,s1-.03,shade(pick(cols),.1)); } X(r0-.05,r1-.05,a,b,burnt?[40,40,38]:[50,56,40]); X(r0+.08,r0+.08,b-.16,b,dk()); });
  X(.42,.56,mb-.05,mb+.25,dk()); X(.4,.4,mb+.2,len-.05,[28,29,25]); for(let k=0;k<5;k++) X(.58,.58,mb+.25+k*.29,mb+.25+k*.29+.17,dk()); for(let k=0;k<6;k++){ const t=k/6*Math.PI*2; L.push([at(new THREE.BoxGeometry(1.4,.14,.14),mb+.95,Math.cos(t)*.5,Math.sin(t)*.5,t),dk()]); } X(.26,.26,len-.05,len+.02,[14,14,14],12);
  if(!burnt) [-1,1].forEach(o=>{ L.push([at(new THREE.CylinderGeometry(.17,.17,2.6,10),1.2,.68,o*.26,0,0,-Math.PI/2),dk()]); L.push([at(new THREE.BoxGeometry(.3,.4,.34),2.35,.6,o*.26),shade(pick(ARM),.08)]); });
  add(merge(L),m.any,0,0,0,g); return g; }

// fire-control tower: panelled concrete shaft, glazed director cab, rotating optical rangefinder, mast with team band
function tower(H,{cab=1,burnt=0}={}){ const {m,bx,bb,mesh,shade,pick,face,skin,trim,glaze,bg,add,THREE,group,merge,broken,YEL}=H, F=face('x',FX1), Z=face('z',FZ1), P={tw:2.3,th:1.5,cols:burnt?SC:PREC,mt:m.any}, top=burnt?CH+6.2:FH;
  if(burnt){ bx(FX0+.3,FX1-.3,CH,top-1,FZ0+.3,FZ1-.3,m.rub); const J=[]; [[F,FZ0,FZ1,s=>top+(s-FZ0)*.5-1],[Z,FX0,FX1,s=>top+1.8-(s-FX0)*.6],[flip(face('x',FX0)),FZ0,FZ1,s=>top+1],[flip(face('z',FZ0)),FX0,FX1,s=>top+.5]].forEach(([Fc,a,b,f])=>{ skin(Fc,a+.1,b-.1,CH+.1,top-2.2,P); const n=Math.round((b-a)/1.15),w=(b-a)/n; for(let i=0;i<n;i++){ const h=Math.max(top-2.2,f(a+(i+.5)*w)+H.J(1.4)); for(let y=top-2.2;y<h;y+=1.6) Fc.bb(J,a+i*w+.04,a+(i+1)*w-.04,y,Math.min(h,y+1.6),-.3,.12,shade(pick(SC),.2)); } }); mesh(J);
    // the rangefinder arm lying on the roof behind the gun
    const L=[]; L.push([bg([FX1+.6,CH+.5,FZ1+1],[FX1+6.4,CH+.9,FZ1+3.6],.45,.45,10),[80,80,78]]); bb(L,FX1+5.8,FX1+7.0,CH+.2,CH+1.4,FZ1+2.8,FZ1+4.2,[70,70,68]); mesh(L); return; }
  bx(FX0+.08,FX1-.08,CH,FH-3.2,FZ0+.08,FZ1-.08,m.black); bx(FX0-.1,FX1+.1,FH-3.35,FH-3.2,FZ0-.1,FZ1+.1,m.slab); bx(FX0-.03,FX1+.03,FH-4.0,FH-3.3,FZ0-.03,FZ1+.03,m.slab);
  [[F,FZ0,FZ1],[Z,FX0,FX1],[flip(face('x',FX0)),FZ0,FZ1],[flip(face('z',FZ0)),FX0,FX1]].forEach(([Fc,a,b],k)=>CN(H).brick(Fc,a,b,CH+.1,FH-3.3,{len:1.1,h:.5,holes:k<2?[[(a+b)/2-.6,(a+b)/2+.6,CH+5.2,CH+6.4],[(a+b)/2-.6,(a+b)/2+.6,CH+2.0,CH+3.2]]:[]}));
  [[F,FZ0,FZ1],[Z,FX0,FX1]].forEach(([Fc,a,b])=>[CH+2.0,CH+5.2].forEach(y=>H.glaze(Fc,(a+b)/2-.6,(a+b)/2+.6,y,y+1.2,1,2,{warm:.3})));
  trim(F,FZ0,FZ1,FH-3.6,.45); trim(Z,FX0,FX1,FH-3.6,.45);
  if(!cab) return;
  // director cab: slightly wider, glazed all round under a visor roof
  const c0=FX0-.4,c1=FX1+.4,d0=FZ0-.4,d1=FZ1+.4; bx(c0,c1,FH-3.2,FH-3.0,d0,d1,m.slab); bx(c0+.2,c1-.2,FH-3.0,FH,d0+.2,d1-.2,m.black);
  [[face('x',c1-.2),d0+.2,d1-.2],[face('z',d1-.2),c0+.2,c1-.2],[flip(face('x',c0+.2)),d0+.2,d1-.2],[flip(face('z',d0+.2)),c0+.2,c1-.2]].forEach(([Fc,a,b])=>glaze(Fc,a+.2,b-.2,FH-2.6,FH-.4,4,2,{warm:.25})); { const C=CN(H),K=[]; for(const [x,z] of [[c0+.2,d0+.2],[c0+.2,d1-.2],[c1-.2,d0+.2],[c1-.2,d1-.2]]) bb(K,x-.2,x+.2,FH-3.0,FH,z-.2,z+.2,shade(C.RED[0],.1)); for(const [Fc,a,b] of [[face('x',c1-.2),d0,d1],[face('z',d1-.2),c0,c1],[flip(face('x',c0+.2)),d0,d1],[flip(face('z',d0+.2)),c0,c1]]) Fc.bb(K,a,b,FH-3.0,FH-2.65,0,.32,shade([150,147,126],.1)); mesh(K); C.tileroof(roofs(C).cab); }
  // rangefinder: turntable, long horizontal tube with end prisms, sighting heads
  add(new THREE.CylinderGeometry(1.2,1.3,.6,16),m.dark,(FX0+FX1)/2,FR+.3,(FZ0+FZ1)/2);
  const g=group((FX0+FX1)/2,FR+.6,(FZ0+FZ1)/2); g.name='rangefinder'; g.rotation.y=-.85; const L=[]; L.push([H.at(new THREE.BoxGeometry(1.8,1.1,1.6),0,.55,0),[92,106,67]]); for(let i=0;i<6;i++) L.push([H.at(new THREE.CylinderGeometry(.42,.42,1.25,14),0,.9,-3.6+i*1.3+.65,Math.PI/2,0,0),shade(pick(i===0||i===5?ARMD:ARM),.08)]);
  [-1,1].forEach(o=>{ L.push([H.at(new THREE.BoxGeometry(.9,1.0,.7),0,.9,o*4.0),[92,106,67]]); L.push([H.at(new THREE.BoxGeometry(.2,.5,.5),.55,.95,o*4.0),[30,40,48]]); }); bb(L,-.9,.9,1.1,1.8,-.6,.6,[68,79,52]);
  add(merge(L),m.any,0,0,0,g);
  // antenna mast with the team band, beacon on top
  { const x=FX0+1.1,z=FZ0+1.1,L=[]; L.push([bg([x,FR-.1,z],[x,FH+6.6,z],.12,.08,6),[128,138,108]]); [2,4].forEach(h=>L.push([bg([x-.8,FH+h,z],[x+.8,FH+h,z],.05,.05,4),[60,66,70]])); mesh(L); add(new THREE.CylinderGeometry(.22,.22,1.0,8),m.team,x,FH+3.2,z); add(new THREE.SphereGeometry(.22,8,6),m.lamp,x,FH+6.7,z); }
  // ladder up the sunny face to the cab
  { const L=[]; for(let y=CH+.4;y<FH-3.2;y+=.55) F.bb(L,FZ0+.5,FZ0+1.2,y,y+.08,.22,.36,DK); [FZ0+.45,FZ0+1.2].forEach(s=>F.bb(L,s,s+.08,CH,FH-3.1,.2,.38,DK)); for(let y=CH+3;y<FH-4;y+=2.4) F.bb(L,FZ0+.3,FZ0+1.4,y,y+.1,.2,1.0,YEL); mesh(L); } }

// shell davit over the roof hatch: yellow post and jib, hoist block, chain
function davit(H){ const {bb,bg,mesh,YEL}=H, L=[], x=(EX0+EX1)/2, z=CZ1-1.0, y=CH+.18; bb(L,x-.3,x+.3,y,y+.4,z-.3,z+.3,[150,148,142]); L.push([bg([x,y,z],[x,y+4.2,z],.16,.14,8),YEL],[bg([x,y+4.1,z],[x,y+4.1,z+3.5],.12,.12,6),YEL],[bg([x,y+2.6,z],[x,y+4.0,z+1.8],.07,.07,4),YEL]); bb(L,x-.2,x+.2,y+3.4,y+3.9,z+3.05,z+3.55,[60,66,70]); L.push([bg([x,y+3.4,z+3.3],[x,3.3,z+3.3],.03,.03,4),[40,40,40]]); bb(L,x-.25,x+.25,2.8,3.3,z+3.05,z+3.55,[60,66,70]); mesh(L); }
}
