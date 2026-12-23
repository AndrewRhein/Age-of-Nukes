// Anti-tank emplacement (game id `atGun`), 2 × 2 tiles. Kills armour that comes into range.
// Shape comes from the job: a heavy, long-barrelled gun in an armoured turret on a concrete drum, sunk in a round
// precast concrete ring. A crew and magazine bunker is built into the back of the ring and carries a sensor mast;
// a portal with a blast door leads through the ring on the shaded side.
// Moving parts, same convention as the old model (B-039): the group named `turret` (userData.part 'TG') turns about
// its own Y axis at the drum centre; the group named `barrel` (userData.part 'BG') sits in it at the trunnion and
// elevates about its Z axis. At rest the barrel points along +X. An empty named `muzzle` marks the muzzle in `barrel`.
{
// ---------- shared by every state (metres) ----------
const RO=12.5, RT=10.6, RI=9.5, YR=3.4, YC=3.8, FL=.6;      // ring: outer foot radius, glacis top radius, inner face, glacis top, coping top, pit floor
const DR=3.4, DY=3.0, TY=3.4;                               // drum radius and top, turret pivot height (top of the slewing ring)
const TRUN=[3.15,1.32,0], MUZ=9.6;                          // trunnion in turret space, muzzle distance along the barrel
const BK={x0:-11.7,x1:-4.6,z0:-11.7,z1:-4.6,h:6.2};         // crew and magazine bunker built into the back of the ring
const MAST=[-9.6,-9.6], MH=16.5;                            // sensor mast on the bunker roof
const PZ0=9.0, PZ1=12.4, PW=2.1, PH=3.3;                    // entrance portal through the ring (+Z side)
const RC=[[164,162,154],[174,172,165],[154,152,146],[180,178,170],[168,165,156]];
const OLIVE=[[112,120,80],[104,112,74],[120,128,86],[98,106,70]], OLIVED=[[84,90,60],[78,84,56]];
const SEED=391;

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
const inBunker=(p,pad=0)=>p[0]>BK.x0-pad&&p[0]<BK.x1+pad&&p[2]>BK.z0-pad&&p[2]<BK.z1+pad;
const inPortal=(p,pad=0)=>Math.abs(p[0])<PW+.5+pad&&p[2]>PZ0-.3-pad;

// lapped panels on the two back faces (-X and -Z) of a box, seen from the other camera angles
const backs=(H,x0,x1,z0,z1,y0,y1,o={})=>{ const fl=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q)}); H.skin(fl(H.face('x',x0)),z0+.05,z1-.05,y0+.05,y1-.05,o); H.skin(fl(H.face('z',z0)),x0+.05,x1-.05,y0+.05,y1-.05,o); };
// ---------- parts ----------
// concrete ring: sloped precast glacis outside, coping blocks, vertical inner face; f limits the height (0..1) for broken states
function ring(H,{upto=1,miss=()=>0,burnt=0,band=1,coping=1,inner=1}={}){ const {shade,pick,m,bb,mesh,PI,BURNT,CONC}=H, cols=burnt?BURNT:RC;
  const yTop=YR*upto, rTop=RO+(RT-RO)*upto, [P,R]=rev(0,0,RO,0,rTop,yTop,0,2*PI);
  const skip=(u,v)=>{ const p=P(u,v); return inBunker(p,.2)||inPortal(p)||miss(u,v); };
  loft(H,P,R,40,Math.max(1,Math.round(2*upto)),{cols,off:.14,skip,var:.18});
  if(inner){ const [Pi,Ri]=rev(0,0,RI,FL,RI,FL+(YC-FL)*upto,0,2*PI); loft(H,Pi,(u,v)=>{ const r=Ri(u,v); return [-r[0],0,-r[2]]; },44,2,{cols,off:.08,skip:(u,v)=>{ const p=Pi(u,v); return inBunker(p,.1)||inPortal(p)||miss(u,v); },var:.14}); }
  // darker precast kerb round the foot
  if(!burnt&&upto>=.3){ const K=[]; for(let i=0;i<48;i++){ const t=(i+.5)/48*2*PI, p=[Math.cos(t)*RO,0,Math.sin(t)*RO]; if(inBunker(p,.5)||inPortal(p,.3)) continue; K.push([H.at(H.GEO(.5,.42,2*(RO+.1)*Math.tan(PI/48)-.07),Math.cos(t)*(RO+.05),.21,Math.sin(t)*(RO+.05),0,-t,0),shade([128,126,120],.12)]); } mesh(K,m.any); }
  // solid body of the ring under the panels
  const L=[]; for(let i=0;i<40;i++){ const t=(i+.5)/40*2*PI, c=Math.cos(t), s=Math.sin(t), rm=(RI+rTop)/2; if(inBunker([c*rm,0,s*rm],.6)||inPortal([c*rm,0,s*rm],.3)||miss((i+.5)/40,.5)) continue; const g=H.at(H.GEO(rTop-RI+.2,yTop,2*rm*Math.tan(PI/40)+.06),c*rm,yTop/2,s*rm,0,-t,0); L.push([g,[70,70,68]]); } mesh(L,m.any);
  if(coping&&upto>=1){ const C=[]; for(let i=0;i<40;i++){ const t0=i/40*2*PI+.006,t1=(i+1)/40*2*PI-.006,tm=(t0+t1)/2,p=[Math.cos(tm)*10,0,Math.sin(tm)*10]; if(inBunker(p,.4)||inPortal(p,.2)||miss((i+.5)/40,1)) continue; const g=H.at(H.GEO(RT-RI+.45,.4,2*RT*Math.tan(PI/40)-.08),Math.cos(tm)*(RI+RT)/2,YC-.2,Math.sin(tm)*(RI+RT)/2,0,-tm,0); C.push([g,burnt?shade(pick(BURNT),.2):shade([206,203,194],.1)]); } mesh(C,m.any);
    if(band&&!burnt){ const T=[]; for(let i=0;i<40;i++){ const tm=(i+.5)/40*2*PI,r=RT+(RO-RT)*.12,p=[Math.cos(tm)*r,0,Math.sin(tm)*r]; if(inBunker(p,.4)||inPortal(p,.4)||i%2) continue; const g=H.at(H.GEO(.12,.32,2*r*Math.tan(PI/40)*1.6),Math.cos(tm)*(r+.15),YR-.42,Math.sin(tm)*(r+.15),0,-tm,Math.atan((RO-RT)/YR)); T.push(g); } H.add(H.merge(T),m.team); } }
}
// pit floor: small precast slabs round the drum
function pit(H,{burnt=0}={}){ const {PI,m,mesh,BURNT}=H; H.add(H.cy(RI+.05,RI+.05,FL,48),m.slab,0,FL/2,0); const [P]=rev(0,0,DR+.2,FL,RI-.05,FL,0,2*PI); loft(H,P,()=>[0,1,0],28,3,{cols:burnt?BURNT:[[168,166,160],[176,174,168],[160,158,153]],off:.05,var:.1,core:0}); }
// concrete drum the turret turns on, with the steel slewing ring
function drum(H,{upto=1,burnt=0,ringOn=1}={}){ const {PI,m,mesh,bb,BURNT}=H, top=FL+(DY-FL)*upto; const [P,R]=rev(0,0,DR,FL,DR-.15,top,0,2*PI); H.add(H.cy(DR-.15,DR,top-FL,32),m.black,0,(top+FL)/2,0); loft(H,P,R,18,Math.max(1,Math.round(2*upto)),{cols:burnt?BURNT:H.CONC,off:.1,core:0});
  if(ringOn&&upto>=1){ H.add(H.cy(DR-.1,DR-.1,TY-DY,32),burnt?m.rub:m.dark,0,(DY+TY)/2,0); H.add(H.cy(DR,DR,.12,32),burnt?m.rub:m.steel,0,TY-.1,0); const L=[]; for(let i=0;i<28;i++){ const t=i/28*2*PI; L.push([H.at(H.GEO(.12,.12,.12),Math.cos(t)*(DR+.02),DY+.12,Math.sin(t)*(DR+.02)),[60,62,64]]); } mesh(L); } }
// the turret: faceted armoured body, bustle, sensors; returns {T,B} groups
function turret(H,{par,burnt=0,barrel=1,tilt,len=MUZ}={}){ const {THREE,group,add,merge,m,shade,pick,PI,at,GEO,cy,bg,BURNT}=H;
  const T=group(0,TY,0,par||H.root); T.name='turret'; T.userData.part='TG';
  const OL=burnt?[[74,76,56],[66,68,50],[82,82,62],[58,58,46]]:OLIVE, OD=burnt?[[50,48,46],[60,56,52]]:OLIVED;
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
  if(burnt){ L.forEach(e=>e[1]=shade(pick(OD),.3)); } add(merge(L),m.any,0,0,0,T);
  // thin team band round the hull, segmented
  if(!burnt){ const B=[]; for(let i=0;i<bot.length;i++){ const j=(i+1)%bot.length, y=1.85, f=(y-Y0)/(Y1-Y0), A=bot[i].map((v,k)=>v+(top[i][k]-v)*f), C=bot[j].map((v,k)=>v+(top[j][k]-v)*f), len=Math.hypot(C[0]-A[0],C[1]-A[1]), n=Math.max(1,Math.round(len/1.1)), nx=(C[1]-A[1])/len, nz=-(C[0]-A[0])/len, sgn=(A[0]+C[0])*nx+(A[1]+C[1])*nz>0?1:-1;
    for(let k=0;k<n;k++){ const a=(k+.08)/n,b=(k+.92)/n, px=A[0]+(C[0]-A[0])*(a+b)/2+sgn*nx*.2, pz=A[1]+(C[1]-A[1])*(a+b)/2+sgn*nz*.2; B.push(at(GEO(len*(b-a),.26,.06),px,y,pz,0,-Math.atan2(C[1]-A[1],C[0]-A[0]),0)); } } add(merge(B),m.team,0,0,0,T); }
  let BG=null; if(barrel){ BG=group(TRUN[0],TRUN[1],TRUN[2],T); BG.name='barrel'; BG.userData.part='BG'; gun(H,BG,{burnt,len}); if(tilt!==undefined) BG.rotation.z=tilt; }
  return {T,B:BG}; }
// the gun itself, in barrel space: +X along the bore, origin on the trunnion axis
function gun(H,P,{burnt=0,len=MUZ}={}){ const {add,merge,m,shade,pick,at,GEO,cy,PI,BURNT}=H, OL=burnt?BURNT:OLIVE, OD=burnt?[[48,46,44],[56,52,50]]:OLIVED, L=[], X=(r0,r1,x0,x1,q,s=16)=>{ if(x1>len+.01) x1=len; if(x1<=x0) return; L.push([at(cy(r1,r0,x1-x0,s),(x0+x1)/2,0,0,0,0,-PI/2),q]); };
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
// crew and magazine bunker: precast walls, flat roof, blast door into the pit
function bunker(H,{stage=3,burnt=0}={}){ const {face,skin,flat,trim,bx,m,mesh,bb,shade,pick,unit,hazard,STEEL,YEL,CONC,BURNT}=H, {x0,x1,z0,z1,h}=BK, X=face('x',x1), Z=face('z',z1), cols=burnt?BURNT:CONC, PB={tw:2.3,th:1.5,cols,mt:m.any};
  if(stage<3) return;
  bx(x0,x1,0,h,z0,z1,m.slab);
  const dX=[-8.6,-6.6,FL,FL+2.6];
  skin(X,z0+.05,z1-.05,.05,h-.05,{...PB,holes:[[dX[0],dX[1],0,dX[3]+.2]]}); skin(Z,x0+.05,x1-.05,.05,h-.05,{...PB,holes:[[-9.6,-6.6,3.4,4.6]]});
  backs(H,x0,x1,z0,z1,0,h,PB); flat(x0,x1,z0,z1,h,{p:.7,o:.25}); if(burnt) return;
  trim(X,z0,z1+.25,h-.55,.42); trim(Z,x0,x1+.25,h-.55,.42);
  // blast door with hazard posts and a lamp; louvred vent on the other face
  X.bx(dX[0]-.3,dX[1]+.3,dX[2],dX[3]+.3,0,.2,m.steel); X.bx(dX[0],dX[1],dX[2],dX[3],.1,.34,m.dark); hazard(X,dX[0]-.65,dX[0]-.3,dX[2],dX[3]+.3,0,.4,1); hazard(X,dX[1]+.3,dX[1]+.65,dX[2],dX[3]+.3,0,.4,1);
  const L=[],Q=[]; X.bb(L,dX[0]+.2,dX[1]-.2,dX[2]+1.2,dX[2]+1.32,.34,.42,[60,62,64]); X.bb(L,dX[1]-.55,dX[1]-.3,dX[2]+.9,dX[2]+1.6,.34,.46,[60,62,64]); X.bb(L,dX[0]-.2,dX[1]+.2,dX[3]+.6,dX[3]+.9,0,1.0,[58,64,70]); X.bb(Q,dX[0]+.4,dX[1]-.4,dX[3]+.5,dX[3]+.6,.2,.9,[255,226,160]);
  for(let k=0;k<6;k++) Z.bb(L,-9.5,-6.7,3.5+k*.18,3.6+k*.18,.05,.36,[120,126,128]); Z.bb(L,-9.7,-6.5,3.35,3.45,0,.4,[90,96,100]); Z.bb(L,-9.7,-6.5,4.55,4.65,0,.4,[90,96,100]);
  // downpipe, sign with a shell picture, conduit
  X.bb(L,z0+.4,z0+.62,.2,h,.2,.42,[214,220,222]); X.bb(L,-11.2,-9.3,3.6,5.0,.05,.15,[44,98,150]); X.bb(L,-10.9,-9.6,4.15,4.45,.15,.22,[240,244,244]); X.bb(L,-9.75,-9.55,4.05,4.55,.15,.22,[240,244,244]);
  mesh(L); mesh(Q,m.sign); unit(-7.0,h+.12,-9.8,2.2,1.1,2.6,1);
  const V=[]; [[-10.6,-6.0],[-5.6,-10.8]].forEach(([x,z])=>{ V.push([H.at(H.cy(.22,.22,.9,8),x,h+.55,z),[150,152,150]],[H.at(H.cy(.5,.42,.3,10),x,h+1.05,z),[120,124,124]]); }); mesh(V); }
// sensor mast with a thermal sight head, beacon and the tallest team band
function mast(H,{upto=1,burnt=0,fallen=0}={}){ const {lattice,mesh,add,merge,m,shade,at,GEO,cy,group,PI,bg}=H, [mx,mz]=MAST, y0=BK.h+.12, top=y0+(MH-y0)*upto, L=[];
  const g=fallen?group(-3.6,FL+.5,-2.6):null;
  const A=fallen?[0,0,0]:[mx,y0,mz], B=fallen?[8.5,0,0]:[mx,top,mz];
  if(fallen){ g.rotation.set(0,PI*.78,.14); }
  lattice(L,A,B,fallen?[0,1,0]:[1,0,0],[0,0,1],.42,burnt?[96,92,88]:[208,212,214],.09);
  if(!fallen&&upto>=1){ L.push([at(GEO(1.6,.15,1.6),mx,y0+.08,mz),[110,114,116]]); L.push([at(GEO(1.0,.12,1.0),mx,top,mz),[90,94,96]],[at(GEO(.95,.8,1.2),mx+.2,top+.5,mz),[94,100,70]],[at(GEO(.06,.45,.65),mx+.69,top+.52,mz),[54,92,104]],[at(cy(.16,.16,1.6,6),mx-.3,top+1.2,mz-.3),[200,204,206]]);
    for(const y of [y0+4.2,y0+8.4]) L.push([at(GEO(1.3,.12,.18),mx,y,mz+.5),[214,160,40]],[at(GEO(.18,.12,1.3),mx+.5,y,mz),[214,160,40]]); }
  add(merge(L),m.any,0,0,0,g||H.root);
  if(!fallen&&upto>=1&&!burnt){ add(cy(.7,.7,.9,8),m.team,mx,top-2.0,mz); add(new H.THREE.SphereGeometry(.22,8,6),m.lamp,mx-.3,top+2.1,mz-.3); } }
// entrance portal through the ring on the shaded side
function portal(H,{burnt=0,door=1}={}){ const {face,skin,bx,m,mesh,bb,hazard,CONC,BURNT}=H, F=face('z',PZ1), cols=burnt?BURNT:CONC;
  bx(-PW-.4,PW+.4,0,PH,PZ0,PZ1,burnt?m.rub:m.slab); skin(F,-PW-.35,PW+.35,.05,PH-.05,{tw:2.3,th:1.5,cols,mt:m.any,holes:door?[[-1.1,1.1,0,2.5]]:[]}); for(const s of [-1,1]) skin(face('x',s*(PW+.4)),PZ0,PZ1,.05,PH-.05,{tw:2.3,th:1.5,cols,mt:m.any});
  if(!burnt) bx(-PW-.6,PW+.6,PH,PH+.35,PZ0-.2,PZ1+.2,m.slab); if(burnt||!door) return;
  F.bx(-1.3,1.3,0,2.7,0,.12,m.steel); F.bx(-1.1,1.1,.05,2.5,.1,.24,m.dark); hazard(F,-1.7,-1.3,0,2.7,0,.3,1); hazard(F,1.3,1.7,0,2.7,0,.3,1);
  const L=[],Q=[]; F.bb(L,-.15,.15,1.0,1.6,.24,.32,[60,62,64]); F.bb(L,-1.6,1.6,2.9,3.05,0,.55,[60,64,70]); F.bb(Q,-.6,.6,2.82,2.9,.1,.5,[255,226,160]); F.bb(L,1.9,2.4,1.4,2.2,0,.12,[44,98,150]); mesh(L); mesh(Q,m.sign);
  H.trim(F,-PW-.4,PW+.4,PH-.45,.4); }
// inside the pit: ammunition lockers, shells on a rack, floodlights on the coping
function kit(H){ const {mesh,bb,shade,pick,at,GEO,cy,rounds,m,add,bg,PI}=H, L=[];
  for(const t of [PI*.88,PI*.97,PI*1.5,PI*1.58]){ const r=RI-.55,x=Math.cos(t)*r,z=Math.sin(t)*r; L.push([at(GEO(.9,1.5,1.3),x,FL+.75,z,0,-t,0),shade([96,104,70],.1)],[at(GEO(.06,1.3,.55),x-Math.cos(t)*.47,FL+.75,z-Math.sin(t)*.47,0,-t,0),[80,86,58]],[at(GEO(.06,.14,.9),x-Math.cos(t)*.48,FL+1.35,z-Math.sin(t)*.48,0,-t,0),[214,160,40]]); }
  const P=[]; rounds(P,-4.6,-2.6); P.forEach(e=>e[0].translate(0,FL,0)); mesh(P);
  for(const [t,a] of [[PI*.78,1],[-PI*.22,-1]]){ const r=(RI+RT)/2,x=Math.cos(t)*r,z=Math.sin(t)*r; L.push([bg([x,YC,z],[x,YC+5.2,z],.1,.08,6),[200,204,206]],[at(GEO(.9,.5,.4),x-Math.cos(t)*.3,YC+5.1,z-Math.sin(t)*.3,0,-t,0),[60,64,70]]); add(GEO(.08,.36,.3),m.lamp,x-Math.cos(t)*.52,YC+5.0,z-Math.sin(t)*.52).rotation.y=-t; }
  // yellow guard rail along the coping round the back half
  for(let i=0;i<=18;i++){ const t=PI*.58+i/18*PI*.62, r=RI+.25, x=Math.cos(t)*r, z=Math.sin(t)*r; if(inBunker([x,0,z],.3)||inPortal([x,0,z],.3)) continue; L.push([bg([x,YC,z],[x,YC+1.05,z],.045,.045,4),[224,170,40]]); const t2=PI*.58+(i+1)/18*PI*.62; if(i<18&&!inBunker([Math.cos(t2)*r,0,Math.sin(t2)*r],.3)) for(const y of [.55,1.05]) L.push([bg([x,YC+y,z],[Math.cos(t2)*r,YC+y,Math.sin(t2)*r],.04,.04,4),[224,170,40]]); }
  // steel ladder over the glacis on the sunny side, drain scuppers and lifting anchors round the foot
  { const t=-.62, c=Math.cos(t), sn=Math.sin(t), ex=-sn, ez=c, at2=(r,y,o)=>[c*r+ex*o,y,sn*r+ez*o];
    for(const o of [-.28,.28]) L.push([bg(at2(RO+.25,0,o),at2(RT+.18,YR+.1,o),.05,.05,4),[60,64,66]],[bg(at2(RT+.18,YR+.1,o),at2(RT-.4,YC+1.0,o),.05,.05,4),[224,170,40]]);
    for(let k=1;k<8;k++){ const f=k/8; L.push([bg(at2(RO+.25+(RT-RO)*f,YR*f,-.28),at2(RO+.25+(RT-RO)*f,YR*f,.28),.035,.035,4),[60,64,66]]); } }
  for(let i=0;i<20;i++){ const t=(i+.5)/20*2*PI, p=[Math.cos(t)*RO,0,Math.sin(t)*RO]; if(inBunker(p,.6)||inPortal(p,.6)) continue; L.push([at(GEO(.5,.22,.5),Math.cos(t)*(RO-.05),.12,Math.sin(t)*(RO-.05),0,-t,0),[70,72,72]]); if(i%2===0){ const r=RO+(RT-RO)*.55; L.push([at(GEO(.22,.05,.22),Math.cos(t+.08)*r,YR*.55+.12,Math.sin(t+.08)*r,0,-t,.53),[110,112,110]]); } }
  mesh(L); }

registerBuilding({ id:'atGun', name:'Anti-tank emplacement', role:'Fixed anti-armour gun · 2 × 2 tiles', dist:66, ty:5.6, seed:SEED,
build(H){ ring(H); pit(H); drum(H); bunker(H); mast(H); portal(H); kit(H); turret(H); },
// 1: ring footing, pit slab, drum starter bars, precast glacis units waiting on dunnage
build1(H){ const {mesh,bb,shade,pick,at,GEO,cy,bg,PI,siteboard,PRIMER,CONC,m,add}=H;
  H.add(H.cy(RO,RO,.35,48),m.slab,0,.175,0); pit(H); const L=[];
  for(let i=0;i<40;i++){ const t=i/40*2*PI; L.push([at(GEO(1.0,.5,1.9),Math.cos(t)*(RI+RT)/2,.6,Math.sin(t)*(RI+RT)/2,0,-t,0),shade(pick(CONC),.15)]); }
  for(let i=0;i<24;i++){ const t=i/24*2*PI; L.push([bg([Math.cos(t)*(DR-.3),FL,Math.sin(t)*(DR-.3)],[Math.cos(t)*(DR-.3),FL+1.7,Math.sin(t)*(DR-.3)],.05,.05,4),[150,82,52]]); }
  [[-1,0],[1,0]].forEach(([s])=>{ for(let k=0;k<3;k++) L.push([at(GEO(2.4,.45,1.4),s*6.2,FL+.3+k*.5,4.2+(k%2)*.1),shade(pick(CONC),.12)]); L.push([at(GEO(2.6,.15,.2),s*6.2,FL+.05,3.7),[150,110,70]],[at(GEO(2.6,.15,.2),s*6.2,FL+.05,4.7),[150,110,70]]); });
  for(let k=0;k<6;k++) L.push([at(GEO(5.5,.22,.22),-3+((k%3)-1)*.1,FL+.12+(k>>1)*.24,-5.2+(k%3)*.3),shade(pick(PRIMER),.2)]);
  for(const [x,z] of [[-RO+.6,0],[RO-.6,0],[0,-RO+.6]]) L.push([at(GEO(.2,1.4,.2),x,.7,z),[224,170,40]]);
  mesh(L); siteboard(5.6,8.2,FL); },
// 2: drum cast, ring units going up with gaps, bunker frame and scaffold
build2(H){ const {mesh,bb,shade,pick,at,GEO,PI,siteboard,steelframe,scaffold,face,m,CONC}=H;
  const gap=(u,v)=>{ const k=Math.floor(u*40); return (k>=4&&k<9)||(k>=28&&k<31)||(v>.5&&k%3===1); };
  ring(H,{upto:.85,miss:gap,coping:0,band:0}); pit(H); drum(H,{ringOn:0});
  steelframe(BK.x0+.3,BK.x1-.3,BK.z0+.3,BK.z1-.3,BK.h,{nx:2,nz:2,floors:2});
  scaffold(face('x',BK.x1),BK.z0+.3,BK.z1-.6,4.6,.3); H.bx(-PW-.4,PW+.4,0,1.6,PZ0,PZ1,m.slab);
  const L=[]; for(let k=0;k<3;k++) L.push([at(GEO(2.2,.45,1.3),6.6,FL+.3+k*.5,-3.5),shade(pick(CONC),.12)]); { const [P,R]=rev(0,0,DR-.05,DY,DR-.05,DY+1.6,0,2*PI); loft(H,P,R,14,1,{cols:[[196,150,92],[180,134,80],[208,164,106]],off:.06,core:0}); }
  for(let i=0;i<8;i++){ const t=i/8*2*PI+.2; L.push([at(GEO(.1,1.9,.1),Math.cos(t)*(DR+.12),DY+.95,Math.sin(t)*(DR+.12)),[60,62,64]]); } for(let i=0;i<16;i++){ const t=i/16*2*PI; L.push([H.bg([Math.cos(t)*(DR-.4),DY,Math.sin(t)*(DR-.4)],[Math.cos(t)*(DR-.4),DY+2.4,Math.sin(t)*(DR-.4)],.04,.04,4),[150,82,52]]); }
  mesh(L); siteboard(6.0,8.0,FL); },
// 3: ring closed, bunker clad, turret set down without its gun, barrel on cribbing, mast half up
build3(H){ const {mesh,bb,shade,pick,at,GEO,PI,siteboard,scaffold,face,m,group,steelframe}=H;
  ring(H,{band:0,miss:(u,v)=>{ const k=Math.floor(u*40); return v>.5&&(k===6||k===7); }}); pit(H); drum(H); bunker(H); portal(H,{door:0}); mast(H,{upto:.45});
  scaffold(face('z',BK.z1),BK.x0+.3,BK.x1-.3,5.2,.3);
  turret(H,{barrel:0}).T.rotation.y=-.5;
  const g=group(-2.2,FL+.45,4.6); g.rotation.y=.3; gun(H,g); const L=[]; for(const x of [-1.6,1.4,4.4]) L.push([at(GEO(.4,.45,1.4),-2.2+x*Math.cos(.3),FL+.22,4.6-x*Math.sin(.3),0,.3,0),[176,130,80]]); mesh(L);
  siteboard(6.0,8.0,FL); },
// 1 destroyed: ring smashed in places, turret blown off the ring and tipped, barrel snapped, bunker burnt out, mast down
destroyed1(H){ const {mesh,bb,shade,pick,at,GEO,PI,scorch,rubble,broken,face,m,BURNT,group}=H;
  scorch(-RO,RO,-RO,RO);
  const miss=(u,v)=>{ const k=Math.floor(u*40); return (k>=2&&k<6)||(k>=17&&k<19&&v>.4)||(k>=33&&k<36&&v>.3); };
  ring(H,{burnt:1,miss,band:0}); pit(H,{burnt:1}); drum(H,{burnt:1});
  const {x0,x1,z0,z1}=BK; H.bx(x0,x1,0,.5,z0,z1,m.slab); broken(face('x',x1),z0,z1,s=>4.8-Math.abs(s+8)*.6); broken(face('z',z1),x0,x1,s=>5.4-Math.abs(s+9)*.7); broken(face('x',x0+.45),z0,z1,s=>5.6); broken(face('z',z0+.45),x0,x1,s=>5.0);
  portal(H,{burnt:1});
  const {T}=turret(H,{burnt:1,len:5.2,tilt:.42}); T.position.set(-.6,TY-.35,1.0); T.rotation.set(.26,.75,-.16); const g2=group(7.4,FL+.3,-6.1); g2.rotation.set(.2,.9,.05); const S=[]; S.push([at(H.cy(.27,.29,3.2,12),1.6,0,0,0,0,-PI/2),[52,50,48]],[at(GEO(.9,.6,.6),3.3,0,0),[48,46,44]]); H.add(H.merge(S),m.any,0,0,0,g2);
  mast(H,{fallen:1,burnt:1});
  rubble(-8.5,8.5,-8.5,8.5,1.2,120,{ember:.08}); rubble(x0,x1,z0,z1,2.4,70,{ember:.1});
  const T2=[]; T2.push(at(GEO(.12,.32,2.6),RO-.9,1.6,-2.6,0,0,.5)); H.add(H.merge(T2),m.team); },
// 2 destroyed: low ring stumps, heap in the pit, the barrel lying across it
destroyed2(H){ const {mesh,at,GEO,PI,scorch,rubble,m,group,cy}=H;
  scorch(-RO,RO,-RO,RO); ring(H,{upto:.3,burnt:1,band:0,coping:0,inner:0,miss:(u)=>{ const k=Math.floor(u*40); return k%7===3; }}); pit(H,{burnt:1});
  rubble(-9.5,9.5,-9.5,9.5,2.1,240,{ember:.05}); rubble(BK.x0,BK.x1,BK.z0,BK.z1,2.4,90);
  const g=group(-1.5,1.5,.6); g.rotation.set(.05,-.35,.07); gun(H,g,{burnt:1,len:7.6});
  const S=[]; S.push([at(cy(2.9,3.0,.6,20),0,0,0,.3,0,.2),[50,48,46]]); const s=H.add(H.merge(S),m.any,1.4,2.2,-1.8); }
}); }
