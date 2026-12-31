// German anti-tank emplacement (de-atGun), 2 × 2 tiles: the same plan as `atGun`. Kept: round ring with a sloped outside, sunken pit with a drum, the heavy gun
// (group `turret` userData.part 'TG' turning about Y, group `barrel` 'BG' elevating about Z, empty `muzzle`, barrel along +X at rest), magazine tower with sensor
// mast at the back, portal through the ring on the shaded side.
// German: a round bastion of pale sandstone blocks with battlements and a red sandstone moulding, oak decking in the pit, a stout round castle tower with
// corbels and a half-timbered gallery for the magazine, a red hipped roof over the portal arch, a gun painted green, brown and black.
{
// ---------- every number (metres): the same as `atGun`, the coping sits lower so that the barrel clears the battlements ----------
const RO=12.5, RT=10.6, RI=9.5, YR=3.4, YC=3.3, FL=.6;      // ring: outer foot radius, glacis top radius, inner face, glacis top, coping top, pit floor
const DR=3.4, DY=3.0, TY=3.4;                               // drum radius and top, turret pivot height (top of the slewing ring)
const TRUN=[3.15,1.32,0], MUZ=9.6;                          // trunnion in turret space, muzzle distance along the barrel
const BK={x0:-11.7,x1:-4.6,z0:-11.7,z1:-4.6,h:6.2};         // crew and magazine bunker built into the back of the ring
const MAST=[-9.6,-9.6], MH=16.5;                            // sensor mast on the bunker roof
const PZ0=9.0, PZ1=12.4, PW=2.1, PH=3.3;                    // entrance portal through the ring (+Z side)
const BTX=-8.1, BTZ=-8.1, BTR=3.45, BTH=5.7;                 // round magazine tower: middle, radius, top of the shaft
const OLIVE=[[94,106,74],[86,98,68],[102,114,80],[94,106,74],[112,80,58]], OLIVED=[[104,74,54],[58,60,54]];
// ---------- small geometry writers ----------
const tri=(p,a,b,c,r)=>{ const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]; if(n[0]*r[0]+n[1]*r[1]+n[2]*r[2]<0) p.push(...a,...c,...b); else p.push(...a,...b,...c); };
const quad=(p,a,b,c,d,r)=>{ tri(p,a,b,c,r); tri(p,a,c,d,r); };
const geo=(THREE,p)=>{ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.computeVertexNormals(); return g; };
const nrm=(C,r)=>{ const a=[C[2][0]-C[0][0],C[2][1]-C[0][1],C[2][2]-C[0][2]],b=[C[3][0]-C[1][0],C[3][1]-C[1][1],C[3][2]-C[1][2]]; let n=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]; const l=Math.hypot(...n)||1; n=n.map(v=>v/l); if(n[0]*r[0]+n[1]*r[1]+n[2]*r[2]<0) n=n.map(v=>-v); return n; };
// one lapped plate between four corners, lifted along its normal, with thin edges
function plate4(THREE,L,C,r,off,q,k=.035){ const n=nrm(C,r),c=[0,1,2].map(i=>(C[0][i]+C[1][i]+C[2][i]+C[3][i])/4),I=C.map(P=>P.map((v,i)=>v+(c[i]-v)*k)),F=I.map(P=>P.map((v,i)=>v+n[i]*off)),B=I.map(P=>P.map((v,i)=>v-n[i]*.03)),p=[];
  quad(p,F[0],F[1],F[2],F[3],n); for(let i=0;i<4;i++){ const j=(i+1)%4; quad(p,B[i],B[j],F[j],F[i],[0,1,2].map(a=>(F[i][a]+F[j][a])/2-c[a])); } L.push([geo(THREE,p),q]); }
// a surface P(u,v) covered in staggered panels over a dark core; R(u,v) points outwards
function loft(H,P,R,nu,nv,o={}){ const {THREE,shade,pick,add,merge,m}=H, L=[], core=[], off=o.off??.1, st=o.stagger??.5, cols=o.cols||H.CONC, sk=o.skip||(()=>0);
  for(let j=0;j<nv;j++){ const sh=(j%2)*st, v0=j/nv, v1=(j+1)/nv; for(let i=-1;i<nu;i++){ const a=Math.max(0,(i+sh)/nu), b=Math.min(1,(i+1+sh)/nu); if(b-a<.25/nu||sk((a+b)/2,(v0+v1)/2)) continue;
    plate4(THREE,L,[P(a,v0),P(b,v0),P(b,v1),P(a,v1)],R((a+b)/2,(v0+v1)/2),off+H.R()*(o.jit??.03),o.col?o.col(i,j):shade(pick(cols),o.var??.22),o.k??.035); } }
  if(o.core!==0) for(let i=0;i<nu;i++) for(let j=0;j<nv;j++){ if(sk((i+.5)/nu,(j+.5)/nv)) continue; quad(core,P(i/nu,j/nv),P((i+1)/nu,j/nv),P((i+1)/nu,(j+1)/nv),P(i/nu,(j+1)/nv),R((i+.5)/nu,(j+.5)/nv)); }
  if(core.length) add(geo(THREE,core),o.coreM||m.black,0,0,0,o.par||H.root); if(L.length) add(merge(L),o.mt||m.any,0,0,0,o.par||H.root); }
// surface of revolution between (r0,y0) and (r1,y1), angles a0..a1 (angle 0 = +X, PI/2 = +Z)
const rev=(cx,cz,r0,y0,r1,y1,a0,a1)=>[(u,v)=>{ const t=a0+(a1-a0)*u,r=r0+(r1-r0)*v; return [cx+Math.cos(t)*r,y0+(y1-y0)*v,cz+Math.sin(t)*r]; },(u,v)=>{ const t=a0+(a1-a0)*u; return [Math.cos(t)*(y1-y0),(r0-r1),Math.sin(t)*(y1-y0)]; }];
const bil=(A,B,C,D)=>(u,v)=>[0,1,2].map(i=>(A[i]*(1-u)+B[i]*u)*(1-v)+(D[i]*(1-u)+C[i]*u)*v);
const inBunker=(p,pad=0)=>Math.hypot(p[0]-BTX,p[2]-BTZ)<BTR-.45+pad;
const inPortal=(p,pad=0)=>Math.abs(p[0])<PW+.5+pad&&p[2]>PZ0-.3-pad;

// ---------- parts ----------
// sandstone ring: sloped blocks, red moulding, battlements, upright inner face
function ring(H,C){ const {shade,pick,m,mesh,PI,at,GEO,THREE}=H, S=C.SAND, Q=C.QUADER, N=44, K=[];
  const [P,R]=rev(0,0,RO,0,RT,YR,0,2*PI); loft(H,P,R,52,5,{col:(i,j)=>shade(pick(j?Q:C.BOSSE),.26),off:.14,skip:(u,v)=>{ const p=P(u,v); return inBunker(p,.2)||inPortal(p); }});
  const [Pi,Ri]=rev(0,0,RI,FL,RI,YC,0,2*PI); loft(H,Pi,(u,v)=>{ const r=Ri(u,v); return [-r[0],0,-r[2]]; },44,3,{cols:Q,off:.08,skip:(u,v)=>{ const p=Pi(u,v); return inBunker(p,.1)||inPortal(p); },var:.2});
  for(let i=0;i<N;i++){ const t=(i+.5)/N*2*PI,c=Math.cos(t),s=Math.sin(t),b=(r0,r1,y0,y1,q,k=1)=>{ const r=(r0+r1)/2; if(inBunker([c*r,0,s*r],.35)||inPortal([c*r,0,s*r],.2)) return; K.push([at(GEO(r1-r0,y1-y0,2*r1*Math.tan(PI/N)*k-.05),c*r,(y0+y1)/2,s*r,0,-t,0),q]); };
    b(RI,RT,.02,YR-.05,[70,66,58]); b(RI-.05,RT+.3,YC-.35,YC,shade(S[1],.12)); b(RO-.2,RO+.3,0,.4,shade(C.BOSSE[0],.16)); if(i%2){ b(RT-.72,RT+.02,YC,YC+.72,shade(pick(Q),.18)); b(RT-.8,RT+.1,YC+.7,YC+.86,shade(S[2],.1)); } }
  mesh(K); const T=[]; for(let i=0;i<40;i+=2){ const tm=(i+.5)/40*2*PI,r=RT+(RO-RT)*.2,p=[Math.cos(tm)*r,0,Math.sin(tm)*r]; if(inBunker(p,.6)||inPortal(p,.4)) continue; T.push(at(GEO(.12,.32,2*r*Math.tan(PI/40)*1.6),Math.cos(tm)*(r+.17),YR-.72,Math.sin(tm)*(r+.17),0,-tm,Math.atan((RO-RT)/YR))); } H.add(H.merge(T),m.team); }
// pit: oak planks laid round the drum, drum of sandstone with the steel slewing ring
function pit(H,C){ const {PI,m,mesh}=H; H.add(H.cy(RI+.05,RI+.05,FL,48),m.slab,0,FL/2,0); const [P]=rev(0,0,DR+.2,FL,RI-.05,FL,0,2*PI); loft(H,P,()=>[0,1,0],24,9,{cols:C.LAERCHE,off:.05,var:.24,core:0,stagger:.5,k:.02});
  const [Pd,Rd]=rev(0,0,DR,FL,DR-.15,DY,0,2*PI); H.add(H.cy(DR-.15,DR,DY-FL,32),m.black,0,(DY+FL)/2,0); loft(H,Pd,Rd,16,4,{cols:C.QUADER,off:.1,core:0}); H.add(H.cy(DR-.1,DR-.1,TY-DY,32),m.dark,0,(DY+TY)/2,0); H.add(H.cy(DR,DR,.12,32),m.steel,0,TY-.1,0); const L=[]; for(let i=0;i<28;i++){ const t=i/28*2*PI; L.push([H.at(H.GEO(.12,.12,.12),Math.cos(t)*(DR+.02),DY+.12,Math.sin(t)*(DR+.02)),[60,62,64]]); } mesh(L); }
// the turret: faceted armoured body, bustle, sensors; returns {T,B} groups
function turret(H,{par,burnt=0,barrel=1,tilt,len=MUZ}={}){ const {THREE,group,add,merge,m,shade,pick,PI,at,GEO,cy,bg,BURNT}=H;
  const T=group(0,TY,0,par||H.root); T.name='turret'; T.userData.part='TG';
  const OL=OLIVE, OD=OLIVED;
  const bot=[[3.7,-1.05],[3.7,1.05],[1.9,2.75],[-3.5,2.75],[-3.5,-2.75],[1.9,-2.75]], top=[[3.0,-.9],[3.0,.9],[1.5,2.25],[-3.25,2.25],[-3.25,-2.25],[1.5,-2.25]], Y0=.28, Y1=2.45;
  H.frustum(bot,top,Y0,Y1,burnt?m.rub:m.dark,T); add(cy(2.95,3.05,.3,28),burnt?m.rub:m.dark,0,.14,0,T);
  // armour plates on every facet
  for(let i=0;i<bot.length;i++){ const j=(i+1)%bot.length, A=[bot[i][0],Y0,bot[i][1]], B=[bot[j][0],Y0,bot[j][1]], C=[top[j][0],Y1,top[j][1]], D=[top[i][0],Y1,top[i][1]], len=Math.hypot(B[0]-A[0],B[2]-A[2]);
    const mid=[(A[0]+B[0])/2,0,(A[2]+B[2])/2]; loft(H,bil(A,B,C,D),()=>[mid[0],.4,mid[2]],Math.max(1,Math.round(len/1.25)),2,{cols:OL,off:.13,var:.12,par:T,core:0,k:.05}); }
  // roof plates
  loft(H,bil([-3.2,Y1,-2.2],[1.4,Y1,-2.2],[1.4,Y1,2.2],[-3.2,Y1,2.2]),()=>[0,1,0],4,3,{cols:OD.concat(OL),off:.07,var:.1,par:T,core:0,stagger:0});
  loft(H,bil([1.4,Y1,-2.2],[2.95,Y1,-.88],[2.95,Y1,.88],[1.4,Y1,2.2]),()=>[0,1,0],1,2,{cols:OL,off:.07,var:.1,par:T,core:0,stagger:0});
  // bustle: ready-round magazine with blow-off panels
  const L=[]; L.push([at(GEO(1.7,1.7,4.4),-4.25,1.3,0),shade(pick(OD),.1)]); for(let k=0;k<3;k++) L.push([at(GEO(1.5,.12,1.3),-4.25,2.2,-1.45+k*1.45),shade(pick(OL),.15)]); for(const s of [-1,1]) for(let k=0;k<3;k++) L.push([at(GEO(1.45,.7,.12),-4.25,.9+(k%2)*.75,s*2.25),shade(pick(OL),.15)],[at(GEO(.5,.65,.12),-3.9+(k-1)*.55,1.65,s*2.25),shade(pick(OL),.15)]);
  // sights, smoke dischargers, hatch, aerials, lifting eyes
  L.push([at(GEO(1.0,.8,.9),.6,Y1+.4,-1.25),shade(pick(OD),.1)],[at(GEO(1.1,.1,1.0),.6,Y1+.85,-1.25),shade(pick(OL),.1)]); L.push([at(cy(.62,.66,.35,12),-1.2,Y1+.18,1.05),shade(pick(OL),.1)],[at(cy(.48,.48,.12,12),-1.2,Y1+.42,1.05),shade(pick(OD),.1)]);
  L.push([at(GEO(.75,.7,.65),.3,Y1+.55,.95),shade(pick(OD),.1)],[at(cy(.18,.22,.4,8),.3,Y1+.2,.95),[60,62,58]]);
  for(const s of [-1,1]){ L.push([at(GEO(.6,.2,.6),1.0,Y1+.1,s*1.95),shade(pick(OD),.1)]); for(let k=0;k<4;k++) L.push([at(cy(.08,.08,.45,8),1.15+(k%2)*.18,Y1+.35+(k>>1)*.16,s*(1.8+(k>>1)*.18),0,0,-1.1),[46,48,44]]); L.push([bg([-2.6,Y1,s*1.7],[-2.75,Y1+3.0,s*1.75],.025,.015,4),[40,40,38]]); }
  for(const [x,z] of [[-2.6,1.9],[-2.6,-1.9],[1.0,1.6],[1.0,-1.6]]) L.push([at(GEO(.2,.18,.08),x,Y1+.09,z),[54,56,52]]);
  add(merge(L),m.any,0,0,0,T);
  // thin team band round the hull, segmented
  if(!burnt){ const B=[]; for(let i=0;i<bot.length;i++){ const j=(i+1)%bot.length, y=1.85, f=(y-Y0)/(Y1-Y0), A=bot[i].map((v,k)=>v+(top[i][k]-v)*f), C=bot[j].map((v,k)=>v+(top[j][k]-v)*f), len=Math.hypot(C[0]-A[0],C[1]-A[1]), n=Math.max(1,Math.round(len/1.1)), nx=(C[1]-A[1])/len, nz=-(C[0]-A[0])/len, sgn=(A[0]+C[0])*nx+(A[1]+C[1])*nz>0?1:-1;
    for(let k=0;k<n;k++){ const a=(k+.08)/n,b=(k+.92)/n, px=A[0]+(C[0]-A[0])*(a+b)/2+sgn*nx*.2, pz=A[1]+(C[1]-A[1])*(a+b)/2+sgn*nz*.2; B.push(at(GEO(len*(b-a),.26,.06),px,y,pz,0,-Math.atan2(C[1]-A[1],C[0]-A[0]),0)); } } add(merge(B),m.team,0,0,0,T); }
  let BG=null; if(barrel){ BG=group(TRUN[0],TRUN[1],TRUN[2],T); BG.name='barrel'; BG.userData.part='BG'; gun(H,BG,{burnt,len}); if(tilt!==undefined) BG.rotation.z=tilt; }
  return {T,B:BG}; }
// the gun itself, in barrel space: +X along the bore, origin on the trunnion axis
function gun(H,P,{burnt=0,len=MUZ}={}){ const {add,merge,m,shade,pick,at,GEO,cy,PI,BURNT}=H, OL=OLIVE, OD=OLIVED, L=[], X=(r0,r1,x0,x1,q,s=16)=>{ if(x1>len+.01) x1=len; if(x1<=x0) return; L.push([at(cy(r1,r0,x1-x0,s),(x0+x1)/2,0,0,0,0,-PI/2),q]); };
  // mantlet and gun shield
  L.push([at(GEO(1.3,1.55,2.1),.05,0,0),shade(pick(OD),.08)],[at(GEO(.3,1.3,1.8),.75,0,0),shade(pick(OL),.1)]); for(const s of [-1,1]) for(const y of [-.45,.45]) L.push([at(GEO(.08,.12,.12),.92,y,s*.7),[50,52,48]]);
  L.push([at(GEO(.35,.3,.3),.85,.55,-.62),[40,44,46]]);
  // tube with thermal sleeve sections, bore evacuator, muzzle brake
  X(.5,.48,.9,1.5,shade(pick(OD),.05)); for(let k=0;k<4;k++) X(.4,.39,1.5+k*.62+.03,1.5+(k+1)*.62-.03,shade(pick(OL),.12)); X(.35,.35,1.5,4.0,[40,42,38]);
  X(.4,.56,4.0,4.3,shade(pick(OD),.05)); X(.56,.56,4.3,5.4,shade(pick(OL),.08)); X(.56,.4,5.4,5.7,shade(pick(OD),.05)); for(let k=0;k<4;k++) X(.37,.36,5.7+k*.7+.03,5.7+(k+1)*.7-.03,shade(pick(OL),.12)); X(.33,.33,5.7,8.6,[40,42,38]);
  if(len>8.7){ L.push([at(GEO(.95,.74,.8),9.08,0,0),shade(pick(OD),.06)]); for(const s of [-1,1]) for(const x of [8.85,9.3]) L.push([at(GEO(.24,.44,.1),x,0,s*.43),[34,36,34]]); L.push([at(GEO(.14,.14,.12),8.4,.38,0),[50,52,48]]); }
  if(!burnt) L.push([at(cy(.575,.575,.2,16),4.85,0,0,0,0,-PI/2),null]);
  const team=L.filter(e=>!e[1]).map(e=>e[0]), rest=L.filter(e=>e[1]);
  add(merge(rest),m.any,0,0,0,P); if(team.length) add(merge(team),m.team,0,0,0,P);
  const tip=new H.THREE.Object3D(); tip.name='muzzle'; tip.position.set(MUZ+.05,0,0); P.add(tip); }
// magazine: stout round tower, red sandstone slits, corbels and battlements, a steel door to the pit
function tower(H,C){ const {m,PI,mesh,add,cy,at,GEO,shade,hazard}=H, S=C.SAND, Q=C.QUADER, x=BTX, z=BTZ, a=PI/4, B=[], L=[], G=[];
  C.rundturm(x,z,BTR+.35,0,1.2,{cols:C.BOSSE,h:.6,len:1.3,taper:.95}); C.rundturm(x,z,BTR,1.1,BTH,{cols:Q,h:.7,len:1.3,slits:[[2.9,4.2,.6,1.4],[4.2,4.2,.6,1.4],[5.3,4.2,.6,1.4]]});
  const r2=BTR+.5, n=12, w=r2*Math.tan(PI/n), y0=BTH+.3, y1=BTH+2.4; C.kragsteine(x,z,BTH-.8,y0,BTR,r2,{n:20,q:S[2]}); add(cy(r2-.02,r2-.02,y1-y0,n).rotateY(PI/2-PI/n),m.black,x,(y0+y1)/2,z);
  for(let k=0;k<n;k++){ const f=C.facet(x,z,r2,k*2*PI/n), P=k%2?[[0,y0+1.15]]:[]; C.fachwerk(f,-w,w,y0,y1,{step:1.2,w:.2,d:.26,holes:C.holes(P,.8,1.0)}); C.fenster(f,P,.8,1.0,{rahmen:'holz',k:.7,warm:.4}); } C.ringbox(B,x,z,y1+.1,r2-.1,{h:.26,d:.34,n:24,q:C.HOLZ[1]});
  C.ringbox(B,x,z,y1+.5,BTR-.05,{h:.6,d:.5,n:18,q:Q[0],v:.25}); C.ringbox(B,x,z,y1+1.15,BTR-.05,{h:.75,d:.5,n:18,every:2,q:Q[2],v:.2}); C.ringbox(B,x,z,y1+1.6,BTR-.13,{h:.18,d:.68,n:18,every:2,q:S[2],w:1.05}); mesh(B); add(cy(r2-.1,r2-.1,.2,24),m.deck,x,y1+.1,z);
  const T=[]; C.ringbox(T,x,z,BTH-1.25,BTR,{h:.4,d:.2,n:20,q:[1,1,1],gap:.12}); mesh(T.map(e=>e[0]),m.team);
  const F=C.facet(x,z,BTR+.12,a); F.bb(L,-1.25,1.25,FL,FL+3.1,-.4,.3,S[1]); F.bb(L,-.9,.9,FL,FL+2.6,.2,.36,[70,78,80]); [.6,1.3,2].forEach(y=>F.bb(L,-.85,.85,FL+y,FL+y+.1,.36,.42,C.STAHL)); [-1.2,.95].forEach(s=>{ for(let k=0;k<5;k++) F.bb(L,s,s+.25,FL+k*.52,FL+(k+1)*.52,.3,.36,k%2?C.SCHWARZ:C.GELB); }); F.bb(L,-1.4,1.4,FL+3.1,FL+3.35,0,.8,S[2]); F.bb(G,-.5,.5,FL+3.0,FL+3.1,.2,.7,[255,226,160]); mesh(L); mesh(G,m.sign); }
// sensor mast on the tower: sight head, beacon and the tallest team band
function mast(H){ const {lattice,add,merge,m,at,GEO,cy}=H, [mx,mz]=MAST, y0=BTH+2.6, top=MH, L=[]; lattice(L,[mx,y0,mz],[mx,top,mz],[1,0,0],[0,0,1],.42,[208,212,214],.09); L.push([at(GEO(1.6,.15,1.6),mx,y0+.08,mz),[110,114,116]],[at(GEO(1.0,.12,1.0),mx,top,mz),[90,94,96]],[at(GEO(.95,.8,1.2),mx+.2,top+.5,mz),[84,96,68]],[at(GEO(.06,.45,.65),mx+.69,top+.52,mz),[54,92,104]],[at(cy(.16,.16,1.6,6),mx-.3,top+1.2,mz-.3),[200,204,206]]); add(merge(L),m.any); add(cy(.7,.7,.9,8),m.team,mx,top-2.0,mz); add(new H.THREE.SphereGeometry(.22,8,6),m.lamp,mx-.3,top+2.1,mz-.3); }
// portal: sandstone arch under a low red hipped roof, low enough for the barrel to pass over it
function portal(H,C){ const {face,m,bx,bb,mesh}=H, F=face('z',PZ1), w=PW+.4, y=2.95; bx(-w+.02,w-.02,0,y,PZ0,PZ1-.02,m.slab); const h=C.torbogen(F,0,1.9,2.4,{cols:C.SAND}), L=[]; C.wall(F,-w,w,0,y,'quader',{k:.7,holes:[h]}); [face('x',w),C.flip(face('x',-w)),C.flip(face('z',PZ0))].forEach((G,i)=>C.wall(G,i<2?PZ0:-w,i<2?PZ1:w,0,y,'quader',{k:.7})); [-1.75,1.5].forEach(s=>{ F.bb(L,s,s+.25,1.5,2.2,0,.45,C.STAHL); }); mesh(L);
  C.seamroof({kind:'hip',mat:'biber',x0:-w,x1:w,z0:PZ0,z1:PZ1,y,h:1.2,over:.35,ax:'x',ins:1.5,fine:.62,s:.6}); }
// pit kit: lockers, shells, floodlights on the wall, guard rail, ladder
function kit(H,C){ const {mesh,shade,at,GEO,rounds,m,add,bg,PI}=H, L=[];
  for(const t of [PI*.88,PI*.97,PI*1.5,PI*1.58]){ const r=RI-.55,x=Math.cos(t)*r,z=Math.sin(t)*r; L.push([at(GEO(.9,1.5,1.3),x,FL+.75,z,0,-t,0),shade(C.HOLZ[2],.1)],[at(GEO(.06,1.3,.55),x-Math.cos(t)*.47,FL+.75,z-Math.sin(t)*.47,0,-t,0),C.TANNE],[at(GEO(.06,.14,.9),x-Math.cos(t)*.48,FL+1.35,z-Math.sin(t)*.48,0,-t,0),C.GELB]); }
  const P=[]; rounds(P,-4.6,-2.6); P.forEach(e=>e[0].translate(0,FL,0)); mesh(P);
  for(const t of [PI*.78,-PI*.22]){ const r=RI+.25,x=Math.cos(t)*r,z=Math.sin(t)*r; L.push([bg([x,YC,z],[x,YC+5.6,z],.1,.08,6),C.STAHL],[at(GEO(.9,.5,.4),x-Math.cos(t)*.3,YC+5.5,z-Math.sin(t)*.3,0,-t,0),[60,64,70]]); add(GEO(.08,.36,.3),m.lamp,x-Math.cos(t)*.52,YC+5.4,z-Math.sin(t)*.52).rotation.y=-t; }
  { const t=-.62,c=Math.cos(t),sn=Math.sin(t),q=(r,y,o)=>[c*r-sn*o,y,sn*r+c*o]; for(const o of [-.28,.28]) L.push([bg(q(RO+.25,0,o),q(RT+.18,YR+.1,o),.05,.05,4),[60,64,66]],[bg(q(RT+.18,YR+.1,o),q(RT-.4,YC+1.0,o),.05,.05,4),[224,170,40]]); for(let k=1;k<8;k++){ const f=k/8; L.push([bg(q(RO+.25+(RT-RO)*f,YR*f,-.28),q(RO+.25+(RT-RO)*f,YR*f,.28),.035,.035,4),[60,64,66]]); } }
  mesh(L); }

registerBuilding({ id:'de-atGun', name:'German Anti-tank Emplacement', role:'Fixed anti-armour gun · 2 × 2 tiles', dist:66, ty:5.6, seed:391,
build(H){ const C=DE(H); ring(H,C); pit(H,C); tower(H,C); mast(H); portal(H,C); kit(H,C); turret(H); } });
}
