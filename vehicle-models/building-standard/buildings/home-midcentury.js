// Mid-Century Modern House (city style `home-midcentury`), 2 × 2 tiles. Replaces B-098.
// Shape comes from the job: a long, low post-and-beam house under a butterfly roof whose V faces the street on the
// sunlit +X side, with floor-to-ceiling glass and a bow-tie of clerestory glass under the valley. A flat-roofed
// bedroom wing and an open carport on thin steel posts run off the +Z end, a breeze-block screen shields the
// orange front door, and a slab of ledgestone chimney cuts through the roof as the one tall feature.
{
// ---------- shared by every state (metres) ----------
const X0=-6, X1=4, Z0=-8, Z1=4, FL=.45, ZC=-2, YV=4.7, KR=.34, OV=1.1;   // main block, floor, valley line, valley height, roof slope, overhang
const WX0=-6, WX1=-1.2, WZ1=11, WE=4.5;                                   // bedroom wing off the +Z end
const CX1=4.6, CY=3.6, CP=[5.0,7.9,10.6];                                  // carport: front edge, roof underside, posts (z)
const SX=[-2.2,7.0], SZ=[-6.7,-5.7], ST=9.6;                               // stone chimney slab: x span, thickness, top
const BS=[X1+.9,X1+1.15,.9,4.1], BSH=2.8;                                  // breeze-block screen: x0,x1,z0,z1; height
const DOOR=2.6, GL=[-5.4,.7];                                              // front door, living-room glass wall
const CEDAR=[[152,94,58],[140,86,52],[162,102,64],[146,90,56]], WHITE=[240,238,232], PANEL=[[226,224,216],[216,214,206],[232,230,222]];
const ROOFC=[[90,102,112],[100,112,122],[82,94,104],[106,116,124],[94,106,114]], LEDGE=[[178,162,138],[152,138,118],[192,178,152],[138,124,106],[166,148,122]];
const ORANGE=[226,118,38], DK=[46,50,54], STEEL=[70,76,82], LT=[255,222,150], CONC=[[196,192,184],[184,180,172],[204,200,192]];
const roofY=z=>YV+Math.abs(z-ZC)*KR;                                        // butterfly roof height over z
const BOW=z=>roofY(z)-.35;                                                  // top of the clerestory glass

const kit=H=>{ const {m,THREE,V,R,J,shade,pick,mesh,glaze,GEO}=H;
  const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt)});
  const cut=(P,holes)=>{ for(const [p,q,u,v] of holes) P=P.flatMap(([A,B,C,D])=>p>=B||q<=A||u>=D||v<=C?[[A,B,C,D]]:[[A,Math.max(A,p),C,D],[Math.min(B,q),B,C,D],[Math.max(A,p),Math.min(B,q),C,Math.max(C,u)],[Math.max(A,p),Math.min(B,q),Math.min(D,v),D]]).filter(([A,B,C,D])=>B-A>.06&&D-C>.08); return P; };
  // vertical cedar boards, narrow, ends staggered
  const cedar=(F,s0,s1,y0,y1,{cols=CEDAR,holes=[],top=null,w=.3,h=2.2}={})=>{ const L=[],n=Math.max(1,Math.round((s1-s0)/w)),e=(s1-s0)/n,rows=Math.max(1,Math.round((y1-y0)/h)),k=(y1-y0)/rows; for(let i=0;i<n;i++){ const a=s0+i*e,b=a+e,up=top?Math.min(y1,top((a+b)/2)):y1,o=((i*7)%3)/3; for(let j=0;j<=rows;j++){ const c=Math.max(y0,y0+(j-o)*k),d=Math.min(up,y0+(j+1-o)*k); if(d-c<.08) continue; const q=shade(pick(cols),.14); cut([[a,b,c,d]],holes).forEach(([A,B,C,D])=>F.bb(L,A+.025,B-.025,C+.02,D-.02,.02,.1+R()*.03,q)); } } mesh(L); };
  // long thin ledgestone courses
  const ledge=(F,s0,s1,y0,y1,{cols=LEDGE,holes=[],top=null}={})=>{ const L=[],h=.24,rows=Math.max(1,Math.round((y1-y0)/h)),e=(y1-y0)/rows; for(let j=0;j<rows;j++){ const c=y0+j*e; let s=s0-R()*.8; while(s<s1-.02){ const a=Math.max(s0,s),b=Math.min(s1,s+.6+R()*1.1); s=b; const up=top?Math.min(c+e,top((a+b)/2)):c+e; if(up-c<.08||b-a<.08) continue; const q=shade(pick(cols),.24); cut([[a,b,c,up]],holes).forEach(([A,B,C,D])=>F.bb(L,A+.03,B-.03,C+.03,D-.02,.02,.12+R()*.08,q)); } } mesh(L); };
  // flat or gently sloped roof in small lapped panels, between two corners on the same plane
  const panels=(o,u,v,{w=1.1,h=.85,cols=ROOFC,lift=.12}={})=>{ const O=V(...o),U=V(...u),D=V(...v),lu=U.length(),lv=D.length(),e=U.clone().normalize(),d=D.clone().normalize(),n=new THREE.Vector3().crossVectors(d,e); if(n.y<0) n.negate(); const B=new THREE.Vector3().crossVectors(e,n),M=new THREE.Matrix4().makeBasis(e,n,B),fl=B.dot(d)<0?-1:1,L=[],rows=Math.max(1,Math.round(lv/h)),nc=Math.max(1,Math.round(lu/w)),cw=lu/nc,rh=lv/rows;
    for(let j=0;j<rows;j++) for(let i=-(j%2);i<nc;i++){ const a=Math.max(0,i*cw+(j%2)*cw/2),b=Math.min(lu,(i+1)*cw+(j%2)*cw/2); if(b-a<.15) continue; const g=GEO(b-a-.09,.08,rh+.02); g.applyMatrix4(new THREE.Matrix4().makeRotationX(fl*.08)).applyMatrix4(M); const P=O.clone().addScaledVector(e,(a+b)/2).addScaledVector(d,(j+.5)*rh).addScaledVector(n,lift); g.translate(P.x,P.y,P.z); L.push([g,shade(pick(cols),.26)]); }
    mesh(L); const g=GEO(lu,.3,lv); g.applyMatrix4(M); const C=O.clone().addScaledVector(U,.5).addScaledVector(D,.5).addScaledVector(n,-.08); g.translate(C.x,C.y,C.z); H.add(g,m.black); };
  const band=(F,s0,s1,y,d=.3)=>{ F.bx(s0,s1,y-.12,y+.12,0,d,m.black); const L=[],n=Math.max(1,Math.round((s1-s0)/.9)),w=(s1-s0)/n; for(let i=0;i<n;i++) F.bb(L,s0+i*w+.06,s0+(i+1)*w-.06,y-.08,y+.08,.05,d+.05,[1,1,1]); H.add(H.merge(L.map(e=>e[0])),m.team); };
  // floor-to-ceiling glazing: dark aluminium frames, big panes
  const glass=(F,s0,s1,y0,y1,{n=null,ny=1,warm=.1}={})=>{ const nx=n||Math.max(1,Math.round((s1-s0)/1.3)); glaze(F,s0,s1,y0,y1,nx,ny,{warm,fr:0,d:.03}); const L=[],w=(s1-s0)/nx; for(let i=0;i<=nx;i++) F.bb(L,s0+i*w-.05,s0+i*w+.05,y0,y1,0,.16,DK); F.bb(L,s0-.05,s1+.05,y0-.1,y0,0,.2,DK); F.bb(L,s0-.05,s1+.05,y1,y1+.1,0,.16,DK); mesh(L); };
  // breeze-block screen: square blocks with a cut-out flower in each
  const breeze=(F,s0,s1,y0,y1,{q=[236,232,222]}={})=>{ const L=[],c=.42,nx=Math.round((s1-s0)/c),ny=Math.round((y1-y0)/c),w=(s1-s0)/nx,h=(y1-y0)/ny; for(let i=0;i<nx;i++) for(let j=0;j<ny;j++){ const a=s0+i*w,b=a+w,cc=y0+j*h,d=cc+h,t=shade(q,.06); F.bb(L,a,b,cc,cc+.06,0,.22,t); F.bb(L,a,b,d-.06,d,0,.22,t); F.bb(L,a,a+.06,cc,d,0,.22,t); F.bb(L,b-.06,b,cc,d,0,.22,t); F.bb(L,(a+b)/2-.05,(a+b)/2+.05,cc+.06,d-.06,.02,.2,t); F.bb(L,a+.06,b-.06,(cc+d)/2-.05,(cc+d)/2+.05,.02,.2,t); } mesh(L); };
  return {flip,cut,cedar,ledge,panels,band,glass,breeze}; };

const FRONTH=[[GL[0],GL[1],FL,3.75],[DOOR-.6,DOOR+.6,FL,3.2],[GL[0]-.1,X1,3.75,9]];  // glass wall, door, everything above the transom line (clerestory)

registerBuilding({ id:'home-midcentury', name:'Mid-Century Modern House', role:'Butterfly-roof house with carport · 2 × 2 tiles', dist:52, ty:3.8, seed:987,

build(H){
  const {m,face,block,bb,bx,bg,mesh,shade,pick,glaze,cy,at,GEO,R,J,extrude,root,PI}=H, K=kit(H), {flip,cedar,ledge,panels,band,glass,breeze}=K;
  const L=[], Q=[], FX=face('x',X1), BX=flip(face('x',X0)), FZ=face('z',Z1), NZ=flip(face('z',Z0));
  // ---------- floor slab ----------
  bx(X0-.3,CX1+.3,0,FL,Z0-.3,WZ1+.3,m.slab); { const S=[]; for(let z=Z0-.3;z<WZ1;z+=2.3) for(let x=X0-.3;x<CX1;x+=1.5) bb(S,x+.03,Math.min(CX1+.3,x+1.5)-.03,FL,FL+.04,z+.03,Math.min(WZ1+.3,z+2.3)-.03,shade(pick(CONC),.06)); mesh(S); }
  // ---------- main block under the butterfly ----------
  { const g=extrude([[Z0,FL],[Z1,FL],[Z1,roofY(Z1)],[ZC,YV],[Z0,roofY(Z0)]],X1-X0,m.dark,0,root,0); g.rotation.y=-PI/2; g.position.x=(X0+X1)/2; }
  // street front: glass wall, clerestory bow-tie following the roof, cedar where it is solid
  cedar(FX,Z0,Z1,FL,9,{top:z=>BOW(z)+.3,holes:[[GL[0],GL[1],FL,3.75],[DOOR-.6,DOOR+.6,FL,3.2],[GL[0],Z1-.3,3.9,9],[SZ[0]-.05,SZ[1]+.05,0,20]]});
  glass(FX,GL[0],GL[1],FL+.05,3.75,{n:5}); FX.bb(L,GL[0]-.1,Z1,3.75,3.92,0,.3,WHITE);
  for(let z=GL[0];z<Z1-.35;z+=1.0){ const z1=Math.min(Z1-.3,z+1.0),t=Math.min(BOW(z),BOW(z1)); if(t-3.95>.3) glaze(FX,z+.05,z1-.05,3.95,t,1,1,{warm:.12,fr:0,d:.03}); FX.bb(L,z-.05,z+.05,3.92,BOW(z)+.05,0,.16,DK); }
  // entry: orange door with a narrow light, house number plate, wall lamp
  FX.bb(L,DOOR-.6,DOOR+.6,FL,3.2,.02,.14,ORANGE); FX.bb(L,DOOR-.38,DOOR-.3,1.0,2.9,.14,.2,[230,226,210]); glaze(FX,DOOR+.65,DOOR+.95,FL+.05,3.2,1,3,{fr:0,d:.03,warm:.3}); FX.bb(Q,DOOR-1.3,DOOR-.9,2.5,2.9,.05,.25,LT); FX.bb(L,DOOR-1.35,DOOR-.85,2.45,2.95,0,.06,DK);
  [Z0+.05,Z1-.05].forEach(z=>FX.bb(L,z-.12,z+.12,FL,roofY(z),0,.25,WHITE));
  // back: sliding glass to the garden, cedar elsewhere
  cedar(BX,Z0,Z1,FL,9,{top:z=>roofY(z),holes:[[-5.6,1.0,FL,3.7],[1.8,3.2,1.8,3.4]]}); glass(BX,-5.6,1.0,FL+.05,3.7,{n:6}); glass(BX,1.8,3.2,1.8,3.4,{n:1}); BX.bb(L,Z0,Z1,3.7,3.86,0,.24,WHITE);
  // ends: cedar with a high ribbon window
  cedar(NZ,X0,X1,FL,9,{top:()=>roofY(Z0),holes:[[-5,3,3.1,4.6],[SX[0],SX[1],0,20]]}); glass(NZ,-5,SX[0]-.1,3.1,4.6,{n:3});
  cedar(FZ,X0,X1,WE,9,{top:()=>roofY(Z1)});
  // ---------- butterfly roof: two shallow planes falling to the valley, white fascia, beam ends ----------
  { const zA=Z0-OV, zB=Z1+OV, xa=X0-OV, xb=X1+OV;
    panels([xa,roofY(zA)+.15,zA],[xb-xa,0,0],[0,roofY(ZC)-roofY(zA),ZC-zA]); panels([xa,roofY(ZC)+.15,ZC],[xb-xa,0,0],[0,roofY(zB)-roofY(ZC),zB-ZC]);
    // fascia: deep white edge following the V on both long sides, straight on the ends
    [xa,xb].forEach(x=>{ L.push([bg([x,roofY(zA)+.05,zA],[x,roofY(ZC)+.05,ZC],.24,.24,4),WHITE],[bg([x,roofY(ZC)+.05,ZC],[x,roofY(zB)+.05,zB],.24,.24,4),WHITE]); }); [zA,zB].forEach(z=>bb(L,xa,xb,roofY(z)-.2,roofY(z)+.3,z-.12,z+.12,WHITE));
    { const T=[]; [xb+.1].forEach(x=>{ for(let k=0;k<12;k++){ const za=zA+k*(ZC-zA)/12+.06,zb=zA+(k+1)*(ZC-zA)/12-.06; T.push([bg([x,roofY(za)-.02,za],[x,roofY(zb)-.02,zb],.09,.09,4),[1,1,1]]); const zc=ZC+k*(zB-ZC)/12+.06,zd=ZC+(k+1)*(zB-ZC)/12-.06; T.push([bg([x,roofY(zc)-.02,zc],[x,roofY(zd)-.02,zd],.09,.09,4),[1,1,1]]); } }); H.add(H.merge(T.map(e=>e[0])),m.team); }
    // exposed glulam beam ends under the eaves
    for(let z=Z0+.6;z<Z1;z+=1.5){ if(z>SZ[0]-.4&&z<SZ[1]+.4) continue; bb(L,X1-.1,xb-.15,roofY(z)-.55,roofY(z)-.12,z-.12,z+.12,shade(CEDAR[0],.05)); bb(L,xa+.15,X0+.1,roofY(z)-.55,roofY(z)-.12,z-.12,z+.12,shade(CEDAR[0],.05)); }
    // scupper and rain chain at the valley, gravel basin
    bb(L,xb-.1,xb+.5,YV-.1,YV+.15,ZC-.25,ZC+.25,[150,112,70]); for(let y=YV-.3;y>FL+.4;y-=.22) L.push([at(new H.THREE.TorusGeometry(.08,.025,4,8),xb+.35,y,ZC,0,(y*7)%2>1?PI/2:0,0),[164,124,78]]); { const G=[]; for(let k=0;k<26;k++) G.push([at(GEO(.16,.1,.14),xb+.35+J(.9),.06,ZC+J(.9),0,R()*3,0),shade([170,166,158],.3)]); mesh(G); }
    // flat skylights and a slim vent stack on the roof
    { const S=[]; [-6.2,2.2].forEach(z=>{ bb(L,-1.6,.2,roofY(z)+.05,roofY(z)+.42,z-.7,z+.7,WHITE); S.push([at(GEO(1.6,.08,1.2),-.7,roofY(z)+.46,z,KR*Math.sign(z-ZC)*.95,0,0),shade([86,132,144],.2)]); }); mesh(S,m.pane); L.push([bg([-3.8,roofY(-.6),-.6],[-3.8,roofY(-.6)+1.1,-.6],.1,.1,8),[60,62,64]]); } }
  // ---------- ledgestone chimney slab cutting through the roof ----------
  { const [a,b]=SX, [z0,z1]=SZ, F1=face('z',z1), F0=flip(face('z',z0)), E=face('x',b), Bk=flip(face('x',a)), top=x=>x>X1+.5?ST-1.8-(x-X1-.5)*.0:ST;
    block(a,X1+.5,z0,z1,0,ST,m.dark); block(X1+.5,b,z0,z1,0,ST-1.8,m.dark); ledge(F1,a,b,0,ST,{top}); ledge(F0,a,b,0,ST,{top}); ledge(E,z0,z1,0,ST-1.8); ledge(Bk,z0,z1,0,ST); ledge(face('x',X1+.5),z0,z1,ST-1.8,ST);
    bb(L,a-.1,X1+.6,ST,ST+.2,z0-.1,z1+.1,[200,196,188]); bb(L,X1+.5,b+.1,ST-1.8,ST-1.6,z0-.1,z1+.1,[200,196,188]); [[-1.4,-6.2],[-.2,-6.2]].forEach(([x,z])=>bb(L,x-.3,x+.3,ST+.2,ST+.75,z-.25,z+.25,[60,62,64])); band(F1,a+.2,X1+.4,ST-.5,.2); }
  // ---------- breeze-block screen in front of the entry ----------
  { const [x0,x1,z0,z1]=BS, F=face('x',x1); bb(L,x0-.05,x1+.05,FL,FL+.2,z0-.05,z1+.05,[200,196,188]); breeze(F,z0,z1,FL+.2,BSH); breeze(flip(face('x',x0)),z0,z1,FL+.2,BSH); bb(L,x0-.08,x1+.08,BSH,BSH+.14,z0-.08,z1+.08,WHITE); bx(x0,x1,FL+.2,BSH,z0,z1,m.black).scale.x=.4; }
  // planter box with low grasses at the glass wall
  bb(L,X1+.3,X1+1.3,FL,FL+.55,GL[0]+.3,GL[0]+3.3,[170,166,158]); bb(L,X1+.4,X1+1.2,FL+.5,FL+.58,GL[0]+.4,GL[0]+3.2,[96,78,60]); H.tufts([[X1+.8,GL[0]+.8,.6],[X1+.8,GL[0]+1.8,.7],[X1+.8,GL[0]+2.8,.6]]);
  // ---------- bedroom wing: flat roof, pale panels, high ribbon windows ----------
  { const F=face('z',WZ1), B=flip(face('x',WX0)), S=face('x',WX1); block(WX0,WX1,Z1,WZ1,FL,WE,m.dark);
    cedar(F,WX0,WX1,FL,WE,{cols:PANEL,w:1.2,h:2.4,holes:[[WX0+.6,WX1-.6,2.9,4.0]]}); glass(F,WX0+.6,WX1-.6,2.9,4.0,{n:4}); cedar(B,Z1,WZ1,FL,WE,{cols:PANEL,w:1.2,h:2.4,holes:[[5,10.2,2.9,4.0]]}); glass(B,5,10.2,2.9,4.0,{n:4});
    cedar(S,Z1,WZ1,FL,WE,{cols:CEDAR,holes:[[7.2,8.2,FL,3.0]]}); S.bb(L,7.2,8.2,FL,3.0,.02,.12,[96,110,118]); S.bb(L,7.1,8.3,3.0,3.12,0,.16,WHITE);
    panels([WX0-.6,WE+.25,Z1],[WX1-WX0+.6,0,0],[0,0,WZ1+.6-Z1]); bb(L,WX0-.7,WX1,WE+.0,WE+.5,WZ1+.5,WZ1+.7,WHITE); bb(L,WX0-.7,WX0-.5,WE,WE+.5,Z1,WZ1+.7,WHITE); band(face('z',WZ1+.7),WX0-.6,WX1-.1,WE+.25,.08); }
  // ---------- carport: thin flat roof on slim steel posts, storage wall behind ----------
  { const z0=Z1+.15, z1=WZ1+.6, x0=WX1, F=face('x',CX1+.3); panels([x0,CY+.45,z0],[CX1+.3-x0,0,0],[0,0,z1-z0],{w:1.6,h:1.3});
    bb(L,x0,CX1+.4,CY,CY+.45,z1-.2,z1,WHITE); bb(L,CX1+.2,CX1+.4,CY,CY+.45,z0,z1,WHITE); band(F,z0+.2,z1-.2,CY+.22,.12); bb(L,x0,CX1+.2,CY-.25,CY,z0,z0+.2,shade(CEDAR[0],.05));
    CP.forEach(z=>{ bb(L,CX1-.1,CX1+.08,FL,CY,z-.09,z+.09,STEEL); bb(L,CX1-.22,CX1+.2,FL,FL+.08,z-.2,z+.2,STEEL); }); for(let x=x0+.8;x<CX1;x+=1.6) bb(L,x-.08,x+.08,CY-.35,CY,z0,z1-.2,shade(CEDAR[1],.06));
    { const S=[]; for(let z=z0+.5;z<z1-.2;z+=1.0) bb(S,x0+.1,CX1-.1,FL+.05,FL+.07,z-.03,z+.03,[160,156,150]); mesh(S); } bb(Q,CX1-1.2,CX1-.4,CY-.12,CY-.05,7.6,8.2,LT); }
  mesh(L); if(Q.length) mesh(Q,m.sign);
},

// 1: slab poured, chimney footing in stone, first steel posts, beams stacked
build1(H){
  const {m,face,block,bb,bx,mesh,shade,pick,siteboard}=H, K=kit(H), {flip,ledge}=K, L=[];
  bx(X0-.3,CX1+.3,0,FL,Z0-.3,WZ1+.3,m.slab);
  { const [a,b]=SX,[z0,z1]=SZ; block(a,b,z0,z1,0,1.4,m.dark); ledge(face('z',z1),a,b,0,1.4); ledge(face('x',b),z0,z1,0,1.4); }
  CP.forEach(z=>bb(L,CX1-.1,CX1+.08,FL,1.3,z-.09,z+.09,STEEL)); [[X1-.2,-3.5],[X1-.2,.7],[X0+.2,-3.5],[X0+.2,.7]].forEach(([x,z])=>bb(L,x-.12,x+.12,FL,1.0,z-.12,z+.12,shade(CEDAR[0],.1)));
  for(let k=0;k<4;k++) bb(L,-4,4.2,FL+k*.3,FL+k*.3+.28,6.4+(k%2)*.1,7.0,shade(CEDAR[k%4],.1)); for(let k=0;k<5;k++) bb(L,-5,-3.4,FL+k*.2,FL+k*.2+.18,8.2,9.8,shade(LEDGE[k%5],.15));
  // plumbing stubs
  [[-2,-1],[-3.5,6.5]].forEach(([x,z])=>bb(L,x-.06,x+.06,FL,FL+.6,z-.06,z+.06,[220,220,214]));
  mesh(L); siteboard(5.8,-3.2,0);
},

// 2: post-and-beam frame: posts, glulam beams already in the V, carport steel, chimney half up
build2(H){
  const {m,face,block,bb,bx,bg,mesh,shade,siteboard,scaffold}=H, K=kit(H), {flip,ledge}=K, L=[], WD=CEDAR[0];
  bx(X0-.3,CX1+.3,0,FL,Z0-.3,WZ1+.3,m.slab);
  // posts every 1.5 m along both long walls, beams across following the butterfly
  for(let z=Z0;z<=Z1+.01;z+=1.5){ [X0+.12,X1-.12].forEach(x=>bb(L,x-.12,x+.12,FL,roofY(z)-.4,z-.12,z+.12,shade(WD,.08))); bb(L,X0-OV,X1+OV,roofY(z)-.4,roofY(z)-.05,z-.1,z+.1,shade(WD,.08)); }
  [X0+.12,X1-.12].forEach(x=>{ L.push([bg([x,roofY(Z0)-.3,Z0],[x,YV-.3,ZC],.14,.14,4),shade(WD,.06)],[bg([x,YV-.3,ZC],[x,roofY(Z1)-.3,Z1],.14,.14,4),shade(WD,.06)]); });
  // wing studs, carport posts and beams
  for(let z=Z1;z<=WZ1+.01;z+=.6) [WX0+.1,WX1-.1].forEach(x=>bb(L,x-.05,x+.05,FL,WE,z-.05,z+.05,[196,150,92])); bb(L,WX0,WX1,WE-.15,WE,Z1,WZ1,[196,150,92]);
  CP.forEach(z=>bb(L,CX1-.1,CX1+.08,FL,CY,z-.09,z+.09,STEEL)); bb(L,CX1-.12,CX1+.1,CY,CY+.3,Z1+.2,WZ1,STEEL);
  { const [a,b]=SX,[z0,z1]=SZ; block(a,b,z0,z1,0,4.4,m.dark); ledge(face('z',z1),a,b,0,4.4); ledge(face('x',b),z0,z1,0,4.4); ledge(flip(face('z',z0)),a,b,0,4.4); scaffold(face('z',z1),X1+.4,b-.2,4.8,.1); }
  // breeze blocks on a pallet
  for(let k=0;k<3;k++) bb(L,5.4,6.4,FL+k*.42,FL+k*.42+.4,1.2,2.2,[232,228,218]);
  mesh(L); siteboard(5.8,-3.2,0);
},

// 3: roof decked in the V, half its panels on, cedar on the ends, front glass not yet set, screen half built
build3(H){
  const {m,face,block,bb,bx,bg,mesh,shade,siteboard,scaffold,extrude,root,PI}=H, K=kit(H), {flip,cedar,ledge,panels,breeze}=K, L=[], PLY=[[204,176,128],[192,164,116],[214,188,140]];
  const FX=face('x',X1);
  bx(X0-.3,CX1+.3,0,FL,Z0-.3,WZ1+.3,m.slab);
  { const g=extrude([[Z0,FL],[Z1,FL],[Z1,roofY(Z1)],[ZC,YV],[Z0,roofY(Z0)]],X1-X0,m.dark,0,root,0); g.rotation.y=-PI/2; g.position.x=(X0+X1)/2; }
  cedar(flip(face('z',Z0)),X0,X1,FL,9,{top:()=>roofY(Z0),holes:[[SX[0],SX[1],0,20]]}); cedar(flip(face('x',X0)),Z0,Z1,FL,9,{cols:PLY,w:1.2,h:2.4,top:z=>roofY(z)});
  // front: frames only, openings dark
  cedar(FX,Z0,Z1,FL,9,{cols:PLY,w:1.2,h:2.4,top:z=>roofY(z),holes:[[GL[0],GL[1],FL,3.75],[DOOR-.6,DOOR+.6,FL,3.2],[GL[0],Z1-.3,3.9,9],[SZ[0]-.05,SZ[1]+.05,0,20]]}); [[GL[0],GL[1],FL,3.75],[DOOR-.6,DOOR+.6,FL,3.2]].forEach(([a,b,c,d])=>FX.bx(a,b,c,d,0,.04,m.black)); for(let z=GL[0];z<Z1-.3;z+=1.0){ const t=Math.min(BOW(z),BOW(z+1)); if(t>4) FX.bx(z,Math.min(Z1-.3,z+1),3.9,t,0,.04,m.black); } for(let z=Z0;z<=Z1;z+=1.0) bb(L,X1-.05,X1+.12,FL,Math.min(roofY(z),9),z-.06,z+.06,[60,64,68]); bb(L,X1-.05,X1+.15,3.75,3.9,GL[0],Z1,[60,64,68]);
  { const zA=Z0-OV,zB=Z1+OV,xa=X0-OV,xb=X1+OV; panels([xa,roofY(zA)+.15,zA],[xb-xa,0,0],[0,roofY(ZC)-roofY(zA),ZC-zA]); panels([xa,roofY(ZC)+.15,ZC],[xb-xa,0,0],[0,roofY(zB)-roofY(ZC),zB-ZC],{cols:PLY,w:2.4,h:1.2}); }
  { const [a,b]=SX,[z0,z1]=SZ; block(a,b,z0,z1,0,ST-.6,m.dark); ledge(face('z',z1),a,b,0,ST-.6); ledge(face('x',b),z0,z1,0,ST-.6); ledge(flip(face('z',z0)),a,b,0,ST-.6); }
  { const [x0,x1,z0,z1]=BS; bb(L,x0-.05,x1+.05,FL,FL+.2,z0-.05,z1+.05,[200,196,188]); breeze(face('x',x1),z0,z1,FL+.2,1.6); }
  // wing closed in, carport roof on
  block(WX0,WX1,Z1,WZ1,FL,WE,m.dark); cedar(face('z',WZ1),WX0,WX1,FL,WE,{cols:PLY,w:1.2,h:2.4}); cedar(face('x',WX1),Z1,WZ1,FL,WE,{cols:PLY,w:1.2,h:2.4}); panels([WX0-.6,WE+.25,Z1],[WX1-WX0+.6,0,0],[0,0,WZ1+.6-Z1]);
  CP.forEach(z=>bb(L,CX1-.1,CX1+.08,FL,CY,z-.09,z+.09,STEEL)); panels([WX1,CY+.45,Z1+.15],[CX1+.3-WX1,0,0],[0,0,WZ1+.45-Z1],{w:1.6,h:1.3}); bb(L,CX1+.2,CX1+.4,CY,CY+.45,Z1+.15,WZ1+.6,[240,238,232]);
  scaffold(FX,Z0+.4,SZ[0]-.4,4.6,.35); scaffold(FX,SZ[1]+.4,GL[0]+2.6,4.8,.35);
  mesh(L); siteboard(5.8,-3.2,0);
},

// 1: glass blown out, roof planes collapsed into the valley, cedar charred, the stone chimney slab stands
destroyed1(H){
  const {m,face,block,bb,bx,bg,mesh,shade,pick,rubble,scorch,at,GEO,R,J,PI}=H, K=kit(H), {flip,cedar,ledge,breeze,band,panels}=K, L=[];
  const CH=[[58,48,42],[44,38,34],[72,60,52],[36,32,30]], SL=LEDGE.map(q=>q.map(v=>v*.62+20));
  scorch(X0-.5,CX1+.5,Z0-.5,WZ1+.5); bx(X0-.3,CX1+.3,0,FL,Z0-.3,WZ1+.3,m.slab); { const S=[],BC=[[70,66,62],[54,50,46],[88,84,78],[112,108,100],[150,146,138]]; for(let z=Z0-.3;z<WZ1;z+=2.3) for(let x=X0-.3;x<CX1;x+=1.5) bb(S,x+.03,Math.min(CX1+.3,x+1.5)-.03,FL,FL+.05,z+.03,Math.min(WZ1+.3,z+2.3)-.03,shade(pick(BC),.2)); mesh(S); }
  // charred posts, some leaning, two broken beams
  for(let z=Z0;z<=Z1+.01;z+=1.5){ const t=1.6+R()*2.4; [X0+.12,X1-.12].forEach((x,i)=>R()<.75?bb(L,x-.12,x+.12,FL,t-i*.4,z-.12,z+.12,pick(CH)):L.push([bg([x,FL,z],[x+J(1.2),t-.6,z+J(1)],.12,.12,4),pick(CH)])); }
  cedar(flip(face('z',Z0)),X0,X1,FL,9,{cols:CH,top:x=>2.2+Math.sin(x*1.4)*1.1,holes:[[SX[0],SX[1],0,20]]}); cedar(flip(face('x',X0)),Z0,Z1,FL,9,{cols:CH,top:z=>1.8+Math.cos(z*1.7)*.9});
  cedar(face('x',X1),Z0,GL[0],FL,9,{cols:CH,top:z=>3.4+Math.sin(z*2.1)*.8,holes:[[SX[0]-.05,SX[1]+.05,0,20]]});
  // the two roof planes fallen in, tipped toward the valley
  { const BR=[[72,76,80],[58,60,62],[86,90,94],[50,50,52]]; [[-6.6,-3.4,.9,.35],[-3.4,-.4,.6,.28],[.2,3.4,.7,-.3]].forEach(([z0,z1,y,t])=>{ [[X0-.6,-.8],[-.6,X1+.6]].forEach(([x0,x1],k)=>{ const yy=y+k*.5+R()*.4, dz=(z1-z0), dy=Math.tan(t)*dz; panels([x0,yy+Math.max(0,dy),z0],[x1-x0-.3,0,0],[0,-dy,dz],{cols:BR,w:1.1,h:.85}); }); }); }
  // the chimney slab stands, sooted, with its scrap of band
  { const [a,b]=SX,[z0,z1]=SZ; block(a,X1+.5,z0,z1,0,ST,m.dark); block(X1+.5,b,z0,z1,0,ST-1.8,m.dark); ledge(face('z',z1),a,b,0,ST,{cols:SL,top:x=>x>X1+.5?ST-1.8:ST-(x<-1?(x+2.2)*.8:0)}); ledge(flip(face('z',z0)),a,b,0,ST,{cols:SL,top:x=>x>X1+.5?ST-1.8:ST}); ledge(face('x',b),z0,z1,0,ST-1.8,{cols:SL}); band(face('z',z1),.2,X1+.4,ST-.5,.2); }
  // breeze screen partly down, wing walls ragged, carport roof hanging from one post
  { const [x0,x1,z0,z1]=BS; bb(L,x0-.05,x1+.05,FL,FL+.2,z0-.05,z1+.05,[150,146,140]); breeze(face('x',x1),z0,z0+1.9,FL+.2,BSH,{q:[150,146,138]}); breeze(face('x',x1),z0+1.9,z1,FL+.2,1.3,{q:[150,146,138]}); }
  cedar(face('z',WZ1),WX0,WX1,FL,WE,{cols:CH,top:x=>2.4+Math.sin(x*2)*.9}); cedar(face('x',WX1),Z1,WZ1,FL,WE,{cols:CH,top:z=>2.0+Math.sin(z*1.6)*.8});
  bb(L,CX1-.1,CX1+.08,FL,CY,CP[2]-.09,CP[2]+.09,STEEL); L.push([bg([CX1,FL,CP[1]],[CX1+.6,2.2,CP[1]-.6],.09,.09,4),STEEL]); panels([WX1,CY+.1,Z1+.3],[0,0,WZ1-Z1-.1],[CX1-WX1+.2,-(CY-1.1),0],{cols:[[96,100,104],[80,84,88],[110,112,116]]}); bb(L,CX1,CX1+.3,.6,1.2,Z1+.3,WZ1+.2,[200,198,192]);
  rubble(X0+.2,X1-.2,Z0+.2,Z1-.2,2.2,200,{ember:.1}); rubble(WX0+.2,WX1-.2,Z1,WZ1-.2,1.4,80);
  mesh(L);
},

// 2: a low heap on the slab, the chimney stump, a few breeze blocks and steel posts
destroyed2(H){
  const {m,face,block,bb,bx,mesh,shade,pick,rubble,scorch,bg,J}=H, K=kit(H), {flip,ledge,breeze}=K, L=[];
  const SL=LEDGE.map(q=>q.map(v=>v*.55+20));
  scorch(X0-.5,CX1+.5,Z0-.5,WZ1+.5); bx(X0-.3,CX1+.3,0,FL,Z0-.3,WZ1+.3,m.slab); { const S=[],BC=[[70,66,62],[54,50,46],[88,84,78],[112,108,100],[150,146,138]]; for(let z=Z0-.3;z<WZ1;z+=2.3) for(let x=X0-.3;x<CX1;x+=1.5) bb(S,x+.03,Math.min(CX1+.3,x+1.5)-.03,FL,FL+.05,z+.03,Math.min(WZ1+.3,z+2.3)-.03,shade(pick(BC),.2)); mesh(S); }
  { const [a,b]=SX,[z0,z1]=SZ; block(a,1.2,z0,z1,0,1.8,m.dark); block(1.2,X1+1.6,z0,z1,0,1.0,m.dark); ledge(face('z',z1),a,X1+1.6,0,1.8,{cols:SL,top:x=>x<1.2?1.8:1.0}); ledge(face('x',X1+1.6),z0,z1,0,1.0,{cols:SL}); ledge(face('x',1.2),z0,z1,1.0,1.8,{cols:SL}); bb(L,a-.05,1.25,1.8,1.9,z0-.05,z1+.05,SL[3]); bb(L,1.2,X1+1.65,1.0,1.1,z0-.05,z1+.05,SL[3]); ledge(flip(face('z',z0)),a,X1+1.6,0,1.8,{cols:SL,top:x=>x<1.2?1.8:1.0}); }
  { const [x0,x1,z0,z1]=BS; breeze(face('x',x1),z0,z0+1.3,0,1.3,{q:[140,136,128]}); }
  CP.forEach((z,i)=>L.push([bg([CX1,FL,z],[CX1+J(.4),FL+.6+i*.25,z+J(.4)],.09,.09,4),[60,64,68]]));
  rubble(X0+.2,X1-.2,Z0+.2,Z1-.2,1.1,280); rubble(WX0+.2,CX1-.2,Z1,WZ1-.2,.8,130);
  mesh(L);
}}); }
