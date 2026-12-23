// Anti-aircraft emplacement (game id `flak`), 2 × 2 tiles. Shoots down aircraft and drones near the base.
// Shape comes from the job: a rotary-cannon close-in weapon with its white fire-control radome, high on a concrete
// tower so it sees over the base. A search radar mast rises from the platform corner. At the foot, a hardened
// magazine block and a generator and loading wing; an ammunition hoist runs up the sunny face, a steel switchback
// stair up the shaded one.
// Moving parts, same convention as the old model (B-077): the group named `turret` (userData.part 'TR') turns about
// its Y axis on the fixed cabinet; the group named `barrel` (userData.part 'E') holds the gun, radome and ammunition
// drum and elevates about its Z axis. At rest the barrels point along +X, raised 0.32 rad. An empty named `muzzle`
// marks the muzzle in `barrel`.
{
const SEED=577;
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
// lapped panels on the two back faces (-X and -Z) of a box, seen from the other camera angles
const backs=(H,x0,x1,z0,z1,y0,y1,o={})=>{ const fl=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q)}); H.skin(fl(H.face('x',x0)),z0+.05,z1-.05,y0+.05,y1-.05,o); H.skin(fl(H.face('z',z0)),x0+.05,x1-.05,y0+.05,y1-.05,o); };
// ---------- parts ----------
const TS=3.1, TC=.8, PLY=20.2, PR=5.4, PRC=1.5, SC=1.35;              // tower half size and chamfer, platform deck top, platform half size and chamfer
const A={x0:-11.2,x1:11.2,z0:-11.2,z1:-3.6,h:6.2};          // magazine block behind the tower
const B={x0:3.7,x1:11.2,z0:-3.6,z1:9.4,h:4.3};              // generator and loading wing on the sunny side
const ST={x0:-3.0,x1:3.0,z0:3.35,z1:5.75};                   // switchback stair on the shaded face
const HO={x0:3.1,x1:4.6,z0:-1.2,z1:1.2};                     // ammunition hoist shaft up the sunny face
const MOUNT=1.55, TRY=PLY+MOUNT*SC, EY=2.35, ELEV=.32;          // fixed cabinet height, turret pivot height, trunnion height in turret, rest elevation
const TIP=[4.75,.55,0];                                      // muzzle in barrel space
const RM=[-4.3,-4.3], RMH=28.5;                              // search radar mast on the platform corner
const oct=(h,c)=>[[h,-h+c],[h,h-c],[h-c,h],[-h+c,h],[-h,h-c],[-h,-h+c],[-h+c,-h],[h-c,-h]];
const MG=[[150,156,160],[160,166,170],[142,148,152],[168,172,175]], WH=[[236,236,232],[228,229,226],[242,242,238]];

// concrete shaft: precast panels on the four faces and the chamfers. top limits the height, cut(u,y) knocks panels out
function shaft(H,{top=PLY,burnt=0,cut,core}={}){ const {PI,m,BURNT}=H, cols=burnt?BURNT:[[170,168,161],[180,178,171],[160,158,152],[186,184,176]], O=oct(TS,TC);
  H.frustum(oct(TS-.12,TC-.05),oct(TS-.12,TC-.05),0,core||top,m.black);
  for(let i=0;i<8;i++){ const a=O[i],b=O[(i+1)%8], len=Math.hypot(b[0]-a[0],b[1]-a[1]), mid=[(a[0]+b[0])/2,0,(a[1]+b[1])/2], nv=Math.max(1,Math.round(top/1.55));
    const P=(u,v)=>[a[0]+(b[0]-a[0])*u,top*v,a[1]+(b[1]-a[1])*u];
    loft(H,P,()=>mid,Math.max(1,Math.round(len/1.4)),nv,{cols,off:.12,var:.16,core:0,skip:cut?((u,v)=>cut(i,u,v*top)):undefined}); } }
// stair tower: switchback flights with landings, yellow rails, steel posts
function stairs(H,{upto=1,burnt=0}={}){ const {bb,bg,mesh,shade,YEL}=H, L=[], top=PLY*upto, N=7, rise=PLY/N, xa=-2.0, xb=2.0, zm=(ST.z0+ST.z1)/2, G=burnt?[70,66,62]:[150,156,160], Y=burnt?[86,80,72]:YEL;
  for(const x of [ST.x0,ST.x1]) for(const z of [ST.z0,ST.z1]) bb(L,x-.09,x+.09,0,top+1.0*(upto>=1),z-.09,z+.09,G);
  for(let f=0;f<N;f++){ const y0=f*rise, y1=y0+rise; if(y1>top+.01) break; const up=f%2===0, z0=up?ST.z0:zm, z1=up?zm:ST.z1, x0=up?xa:xb, x1=up?xb:xa;
    for(const z of [z0+.06,z1-.06]) L.push([bg([x0,y0,z],[x1,y1,z],.07,.07,4),G]);
    for(let k=1;k<10;k++){ const t=k/10; bb(L,x0+(x1-x0)*t-.13,x0+(x1-x0)*t+.13,y0+rise*t-.04,y0+rise*t,z0+.1,z1-.1,G); }
    const zo=up?z0+.02:z1-.02; L.push([bg([x0,y0+1.0,zo],[x1,y1+1.0,zo],.04,.04,4),Y]);
    const xl=up?xb:xa; bb(L,Math.min(xl,xl+(up?1:-1)*1.0),Math.max(xl,xl+(up?1:-1)*1.0),y1-.1,y1,ST.z0,ST.z1,G);
    for(const h of [.5,1.0]) bb(L,xl+(up?.95:-1.05),xl+(up?1.05:-.95),y1+h-.05,y1+h+.03,ST.z0,ST.z1,Y); bb(L,xl+(up?.95:-1.05),xl+(up?1.05:-.95),y1,y1+1.03,ST.z1-.08,ST.z1,Y); }
  for(let y=2.9;y<top;y+=rise) bb(L,-2.4,2.4,y-.2,y-.05,3.1,ST.z0,G);
  mesh(L); }
// the gun mount: fixed cabinet, turning turret with yoke, elevating gun with radome and gatling barrels
function mount(H,{par,burnt=0,y=PLY,gunOn=1,elev=ELEV}={}){ const {group,add,merge,m,shade,pick,at,GEO,cy,PI,bg,THREE}=H, MO=group(0,y,0,par||H.root); MO.name='mount'; MO.scale.setScalar(SC); y=0; const P=MO, W=burnt?[[86,84,80],[74,72,70]]:WH, G=burnt?[[60,58,56],[70,66,62]]:MG, L=[];
  // fixed cabinet with doors and louvres
  L.push([at(GEO(3.3,MOUNT-.1,3.3),0,y+(MOUNT-.1)/2,0),shade(pick(G),.06)]);
  for(const s of [-1,1]){ for(const u of [-.8,.8]){ L.push([at(GEO(.06,1.0,1.3),s*1.68,y+.75,u),shade(pick(G),.1)],[at(GEO(1.3,1.0,.06),u,y+.75,s*1.68),shade(pick(G),.1)]); } L.push([at(GEO(.08,.16,.1),s*1.73,y+.8,-.3),[50,52,54]]); }
  L.push([at(GEO(3.5,.12,3.5),0,y+MOUNT-.06,0),[96,100,104]]);
  add(merge(L),m.any,0,0,0,P);
  if(!burnt){ const B=[]; for(const s of [-1,1]){ B.push(at(GEO(2.8,.16,.05),0,y+1.35,s*1.68)); B.push(at(GEO(.05,.16,2.8),s*1.68,y+1.35,0)); } add(merge(B),m.team,0,0,0,P); }
  if(!gunOn) return null;
  const T=group(0,y+MOUNT,0,P); T.name='turret'; T.userData.part='TR';
  const K=[]; K.push([at(cy(1.65,1.7,.14,24),0,.07,0),[96,100,104]],[at(cy(1.55,1.6,.5,24),0,.39,0),shade(pick(G),.05)]);
  for(let i=0;i<20;i++){ const t=i/20*2*PI; K.push([at(GEO(.1,.1,.1),Math.cos(t)*1.64,.16,Math.sin(t)*1.64),[60,62,64]]); }
  for(const s of [-1,1]){ K.push([at(GEO(1.3,2.25,.26),0,1.68,s*1.22),shade(pick(G),.06)],[at(GEO(.32,1.7,.18),-.45,1.4,s*1.42),shade(pick(G),.08)],[at(GEO(.32,1.7,.18),.45,1.4,s*1.42),shade(pick(G),.08)],[at(cy(.36,.36,.24,14),0,EY,s*1.46,PI/2),[90,94,98]]); }
  K.push([at(GEO(.8,.6,.36),-.3,1.7,1.62),shade(pick(G),.05)],[at(GEO(.9,.6,.6),.3,1.0,-1.6),shade(pick(G),.05)]);
  add(merge(K),m.any,0,0,0,T);
  const E=group(0,EY,0,T); E.name='barrel'; E.userData.part='E'; E.rotation.z=elev;
  const Q=[], X=(r0,r1,x0,x1,yy,q,s=16)=>Q.push([at(cy(r1,r0,x1-x0,s),(x0+x1)/2,yy,0,0,0,-PI/2),q]);
  // ammunition drum and gun body under the radome
  X(.78,.78,-2.1,.5,-.35,shade(pick(G),.05)); for(const x of [-1.8,-.9,0,.4]) X(.82,.82,x,x+.1,-.35,[96,100,104]); X(.62,.7,-2.5,-2.1,-.35,shade(pick(G),.05));
  Q.push([at(GEO(2.6,.42,1.25),-.1,.5,0),shade(pick(G),.05)]);
  X(.34,.34,.4,1.6,.55,shade(pick(G),.05)); X(.28,.28,1.6,1.75,.55,[80,84,88]);
  for(let k=0;k<6;k++){ const a=k/6*2*PI; Q.push([at(cy(.062,.062,3.1,6),3.2,.55+Math.cos(a)*.2,Math.sin(a)*.2,0,0,-PI/2),[52,54,56]]); }
  X(.3,.3,2.75,2.9,.55,[80,84,88]); X(.3,.3,4.5,4.72,.55,[80,84,88]);
  for(const s of [-1,1]){ Q.push([bg([-.2,-.1,s*.55],[.8,.4,s*.3],.09,.09,4),shade(pick(G),.05)]); }
  // radome: white cylinder, domed cap, flat search face
  Q.push([at(cy(1.0,1.0,1.75,20),-.15,1.68,0),shade(pick(W),.03)],[at(new THREE.SphereGeometry(1.0,20,8,0,2*PI,0,PI/2),-.15,2.55,0),shade(pick(W),.03)],[at(cy(1.04,1.04,.08,20),-.15,.82,0),[120,124,128]],[at(cy(1.03,1.03,.05,20),-.15,2.55,0),[200,200,196]]);
  Q.push([at(cy(.55,.55,1.2,14),.55,1.15,0),shade(pick(W),.03)],[at(GEO(.7,.7,.7),-1.15,1.2,0),shade(pick(G),.05)]);
  Q.push([at(GEO(.5,.42,.38),.35,.85,-.95),shade(pick(G),.05)],[at(cy(.13,.13,.06,10),.62,.85,-.95,0,0,PI/2),[50,92,108]]);
  if(burnt) Q.forEach(e=>e[1]=shade(pick(e[1][0]>200?W:G),.2));
  add(merge(Q),m.any,0,0,0,E);
  if(!burnt){ const B=[at(cy(1.02,1.02,.22,20),-.15,2.25,0)]; add(merge(B),m.team,0,0,0,E); }
  const tip=new THREE.Object3D(); tip.name='muzzle'; tip.position.set(...TIP); E.add(tip);
  return {T,E}; }
// platform: octagonal steel deck on brackets, yellow rails, deck plates, fascia team band
function platform(H,{burnt=0,rails=1,y=PLY,par}={}){ const PP=par||H.root; const {plate,m,bb,bg,mesh,shade,pick,at,GEO,YEL,PI}=H, O=oct(PR,PRC), L=[];
  H.frustum(O,O,y-.55,y-.05,burnt?m.rub:m.dark,PP);
  loft(H,(u,v)=>[-PR+2*PR*u,y,-PR+2*PR*v],()=>[0,1,0],7,7,{par:PP,cols:burnt?H.BURNT:[[118,124,128],[128,134,138],[110,116,120]],off:.05,var:.1,core:0,stagger:0,skip:(u,v)=>{ const x=Math.abs(-PR+2*PR*u),z=Math.abs(-PR+2*PR*v); return x+z>2*PR-PRC-.4; }});
  for(let i=0;i<8;i++){ const a=O[i],b=O[(i+1)%8], len=Math.hypot(b[0]-a[0],b[1]-a[1]), t=Math.atan2(b[1]-a[1],b[0]-a[0]), nx=(b[1]-a[1])/len, nz=-(b[0]-a[0])/len, sg=(a[0]+b[0])*nx+(a[1]+b[1])*nz>0?1:-1;
    const mx=(a[0]+b[0])/2+sg*nx*.04, mz=(a[1]+b[1])/2+sg*nz*.04;
    L.push([at(GEO(len,.5,.12),mx,y-.3,mz,0,-t,0),burnt?[50,48,46]:[150,156,160]]);
    if(rails&&!burnt){ const n=Math.max(1,Math.round(len/1.3)); for(let k=0;k<=n;k++){ const px=a[0]+(b[0]-a[0])*k/n-sg*nx*.12, pz=a[1]+(b[1]-a[1])*k/n-sg*nz*.12; L.push([bg([px,y,pz],[px,y+1.1,pz],.045,.045,4),YEL]); }
      for(const h of [.55,1.1]) L.push([bg([a[0]-sg*nx*.12,y+h,a[1]-sg*nz*.12],[b[0]-sg*nx*.12,y+h,b[1]-sg*nz*.12],.04,.04,4),YEL]); } }
  // brackets from the shaft to the deck edge
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]) for(const o of [-1.6,1.6]){ const ex=dx||o/1.6*1.6, ez=dz||o/1.6*1.6, sx=dx?dx*TS:o, sz=dz?dz*TS:o; const px=dx?dx*(PR-.4):o, pz=dz?dz*(PR-.4):o; L.push([bg([sx,y-4.2,sz],[px,y-.5,pz],.16,.16,4),burnt?[54,52,50]:[120,126,130]],[bg([sx,y-.6,sz],[px,y-.6,pz],.14,.14,4),burnt?[54,52,50]:[120,126,130]]); }
  H.add(H.merge(L),m.any,0,0,0,PP);
  if(!burnt){ const T=[]; for(let i=0;i<8;i++){ if(i%2) continue; const a=O[i],b=O[(i+1)%8], len=Math.hypot(b[0]-a[0],b[1]-a[1]), t=Math.atan2(b[1]-a[1],b[0]-a[0]), nx=(b[1]-a[1])/len, nz=-(b[0]-a[0])/len, sg=(a[0]+b[0])*nx+(a[1]+b[1])*nz>0?1:-1, n=Math.max(1,Math.round(len/1.2));
    for(let k=0;k<n;k++){ const f=(k+.5)/n; T.push(at(GEO(len/n-.15,.22,.05),a[0]+(b[0]-a[0])*f+sg*nx*.11,y-.3,a[1]+(b[1]-a[1])*f+sg*nz*.11,0,-t,0)); } } H.add(H.merge(T),m.team); } }
// search radar mast on the platform corner
function radar(H,{burnt=0}={}){ const {lattice,mesh,at,GEO,cy,m,add}=H, [x,z]=RM, L=[]; lattice(L,[x,PLY,z],[x,RMH,z],[1,0,0],[0,0,1],.32,burnt?[90,86,82]:[206,210,212],.08);
  L.push([at(GEO(.9,.12,.9),x,RMH,z),[96,100,104]],[at(cy(.3,.34,.5,10),x,RMH+.3,z),[110,114,118]],[at(GEO(.5,.25,3.6),x,RMH+.68,z,0,.6,0),[180,184,186]],[at(GEO(.14,1.1,3.5),x+.2*Math.cos(.6),RMH+1.2,z-.2*Math.sin(.6),0,.6,0),[214,216,214]]);
  add(H.merge(L),m.any); if(!burnt){ add(cy(.55,.55,1.0,8),m.team,x,RMH-1.6,z); add(new H.THREE.SphereGeometry(.2,8,6),m.lamp,x,RMH+1.95,z); } }
// magazine block and generator wing
function annex(H,{stage=3,burnt=0}={}){ const {face,skin,flat,trim,bx,m,mesh,bb,shade,pick,unit,hazard,shutter,pdoor,glaze,stack,CONC,BURNT}=H, cols=burnt?BURNT:CONC, PB={tw:2.3,th:1.5,cols,mt:m.any};
  const AX=face('x',A.x1), AZ=face('z',A.z1), BX=face('x',B.x1), BZ=face('z',B.z1);
  bx(A.x0,A.x1,0,A.h,A.z0,A.z1,m.slab); bx(B.x0,B.x1,0,B.h,B.z0,B.z1,m.slab);
  const door=[-1.5,4.3,0,3.9];
  skin(AZ,A.x0+.05,B.x0-.05,.05,A.h-.05,{...PB,holes:[[-9.5,-7.6,0,2.6]]}); skin(AX,A.z0+.05,A.z1,B.h,A.h-.05,PB); skin(AX,A.z0+.05,A.z1-.05,.05,B.h,PB);
  skin(BX,B.z0+.05,B.z1-.05,.05,B.h-.05,{...PB,holes:[door]}); skin(BZ,B.x0+.05,B.x1-.05,.05,B.h-.05,{...PB,holes:[[5.2,9.6,1.6,3.2]]});
  if(stage<3||burnt) return; backs(H,A.x0,A.x1,A.z0,A.z1,0,A.h,PB);
  flat(A.x0,A.x1,A.z0,A.z1,A.h,{p:.8,o:.3}); flat(B.x0,B.x1,B.z0,B.z1,B.h,{p:.7,o:.3});
  trim(AZ,A.x0,A.x1+.3,A.h-.5,.42); trim(AX,A.z0,A.z1,A.h-.5,.42); trim(BX,B.z0,B.z1+.3,B.h-.5,.42); trim(BZ,B.x0,B.x1+.3,B.h-.5,.42);
  shutter(BX,door[0],door[1],.1,door[3]); hazard(BX,door[0]-.6,door[0],0,door[3]+.1,0,.55,1); hazard(BX,door[1],door[1]+.6,0,door[3]+.1,0,.55,1); BX.bx(door[0]-.8,door[1]+.8,door[3],door[3]+.5,0,.9,m.steel);
  pdoor(AZ,-8.55,[96,104,110],{w:1.5,h:2.5}); 
  const L=[],Q=[]; for(let k=0;k<8;k++) BZ.bb(L,5.3,9.5,1.75+k*.18,1.85+k*.18,.05,.4,[120,126,128]); BZ.bb(L,5.1,9.7,1.55,1.65,0,.45,[90,96,100]); BZ.bb(L,5.1,9.7,3.15,3.25,0,.45,[90,96,100]);
  for(const s of [-6.5,-2.5]) { AZ.bb(L,s-.6,s+.6,3.2,4.0,0,.2,[100,106,110]); for(let k=0;k<3;k++) AZ.bb(L,s-.5,s+.5,3.3+k*.22,3.4+k*.22,.15,.3,[70,74,78]); }
  [[BX,-2.7,3.0],[BX,5.0,3.0],[AZ,-8.55,3.0]].forEach(([F,s,y])=>{ F.bb(L,s-.35,s+.35,y,y+.25,0,.8,[52,60,66]); F.bb(Q,s-.28,s+.28,y-.1,y,.1,.72,[255,226,160]); });
  BX.bb(L,-3.4,-1.9,1.2,2.4,.05,.15,[44,98,150]); BX.bb(L,-3.0,-2.3,1.6,2.0,.15,.22,[240,244,244]); BX.bb(L,6.9,7.1,.2,B.h,.2,.42,[214,220,222]); AX.bb(L,-10.6,-10.38,.2,A.h,.2,.42,[214,220,222]);
  mesh(L); mesh(Q,m.sign);
  unit(-7.5,A.h+.12,-8.0,2.6,1.2,3.0,2); unit(-2.5,A.h+.12,-8.6,2.2,1.0,2.2,1); unit(7.6,B.h+.12,4.2,2.4,1.1,2.4,1); stack(9.4,-.6,B.h+5.2,.55,{y0:B.h,band:0});
  const V=[]; [[6.0,-5.0],[9.8,-8.5],[1.0,-9.2]].forEach(([x,z])=>V.push([H.at(H.cy(.24,.24,.9,8),x,A.h+.55,z),[150,152,150]],[H.at(H.cy(.5,.42,.3,10),x,A.h+1.05,z),[120,124,124]])); mesh(V); }
// ammunition hoist: slim clad shaft up the sunny face of the tower, with a loading door at the wing roof
function hoist(H,{top=PLY-.6,burnt=0}={}){ const {face,skin,bx,m,mesh,bb,BURNT}=H; bx(HO.x0,HO.x1,B.h,top,HO.z0,HO.z1,burnt?m.rub:m.slab); skin(face('x',HO.x1),HO.z0+.05,HO.z1-.05,B.h+.05,top-.05,{tw:1.2,th:1.7,cols:burnt?BURNT:[[150,158,164],[162,170,175],[142,150,156],[170,176,180]]}); skin(face('z',HO.z1),HO.x0+.05,HO.x1-.05,B.h+.05,top-.05,{tw:1.2,th:1.7,cols:burnt?BURNT:[[150,158,164],[162,170,175],[142,150,156]]});
  if(burnt) return; const L=[], F=face('x',HO.x1); F.bb(L,-.8,.8,B.h+.6,B.h+2.4,.1,.25,[90,96,100]); H.hazard(F,-1.0,-.8,B.h+.5,B.h+2.5,.05,.3,1); H.hazard(F,.8,1.0,B.h+.5,B.h+2.5,.05,.3,1); for(let y=B.h+4;y<top-1;y+=3.4) F.bb(L,-.9,.9,y,y+.12,.05,.35,[214,220,222]); mesh(L); }
// generator fuel tank in a low concrete bund, on the open corner
function fuel(H,{burnt=0}={}){ const {bx,m,mesh,at,cy,GEO,shade,pick,PI,bb}=H, L=[], x0=-10.6, x1=-4.4, z0=6.0, z1=9.4;
  bx(x0,x1,0,.25,z0,z1,m.slab); for(const [a,b,c,d] of [[x0,x1,z1-.3,z1],[x0,x1,z0,z0+.3],[x0,x0+.3,z0,z1],[x1-.3,x1,z0,z1]]) bx(a,b,0,.9,c,d,burnt?m.rub:m.slab);
  if(burnt){ L.push([at(cy(1.2,1.2,4.6,16),-7.5,1.0,7.7,0,.2,PI/2-.3),[50,48,46]]); mesh(L); return; }
  for(const x of [-9.4,-5.6]) L.push([at(GEO(.4,1.0,2.2),x,.75,7.7),[150,148,142]]);
  for(let k=0;k<5;k++) L.push([at(cy(1.25,1.25,1.0-.06,18),-9.5+k*1.0+.5,1.95,7.7,0,0,PI/2),shade([226,226,220],.05)]);
  L.push([at(cy(1.25,1.25,.08,18),-10.05,1.95,7.7,0,0,PI/2),[200,200,196]],[at(cy(1.25,1.25,.08,18),-4.95,1.95,7.7,0,0,PI/2),[200,200,196]]);
  L.push([at(cy(.25,.25,.5,10),-7.5,3.3,7.7),[120,124,128]],[at(GEO(.12,.12,3.0),-6.2,3.25,7.7),[224,170,40]],[at(cy(.08,.08,2.4,6),-4.6,1.2,6.4),[60,62,64]]);
  for(const s of [-1,1]) L.push([H.bg([-4.6,2.3,6.4],[-1.6,2.3,6.4+s*0],.07,.07,6),[60,62,64]]);
  mesh(L); const T=[at(GEO(4.8,.3,.05),-7.5,1.95,7.7+1.27)]; H.add(H.merge(T),m.team); }
// tower dressing: vision slots, team band, caged ladder, warning lights
function towerDress(H){ const {face,mesh,bb,m,add,at,GEO}=H, L=[],Q=[], Z=face('z',TS), X=face('x',TS);
  for(let y=6.5;y<PLY-2;y+=4.2){ Z.bb(L,-1.6,-.4,y,y+.5,.08,.22,[40,44,48]); Z.bb(Q,-1.52,-.48,y+.08,y+.42,.12,.24,[80,128,140]); X.bb(L,-2.2,-1.4,y+1.4,y+1.8,.08,.22,[40,44,48]); }
  const T=[]; for(const F of [Z,X,face('z',-TS),face('x',-TS)]) for(let k=0;k<4;k++){ const s0=-TS+TC+.1+k*(2*TS-2*TC-.2)/4, s1=s0+(2*TS-2*TC-.2)/4-.12; const g=[]; F.bb(g,s0,s1,PLY-3.3,PLY-2.9,F.p>0?.1:-.16,F.p>0?.16:-.1,[1,1,1]); T.push(...g.map(e=>e[0])); }
  add(H.merge(T),m.team); mesh(L); mesh(Q,m.pane);
  for(const [x,z] of [[TS-TC/2,TS-TC/2],[TS-TC/2,-TS+TC/2]]) { add(new H.THREE.SphereGeometry(.18,8,6),m.lamp,x+.15,12.2,z+(z>0?.15:-.15)); } }

registerBuilding({ id:'flak', name:'Anti-aircraft emplacement', role:'Rapid-fire air defence · 2 × 2 tiles', dist:80, ty:14.5, seed:SEED,
build(H){ annex(H); shaft(H); towerDress(H); hoist(H); stairs(H); platform(H); mount(H); radar(H); fuel(H); },
// 1: foundation, shaft starter walls with bars, annex footings, precast panels on dunnage
build1(H){ const {mesh,bb,shade,pick,at,GEO,bg,m,siteboard,CONC,PRIMER,YEL}=H; H.bx(-TS-.6,TS+.6,0,.4,-TS-.6,TS+.6,m.slab); H.bx(A.x0,A.x1,0,.35,A.z0,A.z1,m.slab); H.bx(B.x0,B.x1,0,.35,B.z0,B.z1,m.slab);
  shaft(H,{top:2.4}); const L=[]; for(let i=0;i<14;i++){ const t=i/14*2*Math.PI; L.push([bg([Math.cos(t)*2.7,2.4,Math.sin(t)*2.7],[Math.cos(t)*2.7,3.6,Math.sin(t)*2.7],.04,.04,4),[150,82,52]]); }
  for(let k=0;k<4;k++) L.push([at(GEO(2.4,.4,1.6),-6.5+(k%2)*.1,.55+(k>>1)*.45,5.0+(k%2)*1.7),shade(pick(CONC),.12)]); for(let k=0;k<6;k++) L.push([at(GEO(5,.22,.22),7.4,.5+(k>>1)*.25,-7.5+(k%3)*.3),shade(pick(PRIMER),.2)]);
  for(const [x,z] of [[A.x0+.3,A.z0+.3],[A.x1-.3,A.z0+.3],[B.x1-.3,B.z1-.3],[A.x0+.3,A.z1-.3]]) bb(L,x-.12,x+.12,.35,1.7,z-.12,z+.12,YEL); mesh(L); siteboard(-8.0,4.2,0); },
// 2: shaft climbing with its jump form, annex frame, first flights of stairs, scaffold
build2(H){ const {mesh,bb,shade,pick,at,GEO,m,siteboard,steelframe,scaffold,face}=H; const top=14.5; shaft(H,{top});
  const L=[]; for(const s of [-1,1]){ bb(L,-TS-1.2,TS+1.2,top-.1,top+.05,s*(TS+.1),s*(TS+1.2),[196,150,92]); bb(L,s*(TS+.1),s*(TS+1.2),top-.1,top+.05,-TS-1.2,TS+1.2,[196,150,92]); }
  for(const x of [-TS-1.15,TS+1.15]) for(const z of [-TS-1.15,TS+1.15]){ bb(L,x-.06,x+.06,top-2.4,top+1.2,z-.06,z+.06,[176,182,186]); }
  for(const s of [-1,1]){ bb(L,-TS-1.2,TS+1.2,top+1.0,top+1.1,s*(TS+1.15)-.05,s*(TS+1.15)+.05,[224,170,40]); bb(L,s*(TS+1.15)-.05,s*(TS+1.15)+.05,top+1.0,top+1.1,-TS-1.2,TS+1.2,[224,170,40]); bb(L,-TS,TS,top,top+1.8,s*(TS-.05)-.1,s*(TS-.05)+.1,[200,170,120]); }
  mesh(L); H.bx(A.x0,A.x1,0,.35,A.z0,A.z1,m.slab); H.bx(B.x0,B.x1,0,.35,B.z0,B.z1,m.slab);
  steelframe(A.x0+.3,A.x1-.3,A.z0+.3,A.z1-.3,A.h,{nx:4,nz:2,floors:2}); steelframe(B.x0+.3,B.x1-.3,B.z0+.3,B.z1-.3,B.h,{nx:2,nz:3,floors:1});
  stairs(H,{upto:.45}); scaffold(face('z',B.z1),B.x0+.4,B.x1-.4,3.6,.3); siteboard(-8.0,4.2,0); },
// 3: shaft and deck done, cabinet set, gun module still on the wing roof, annex closed but one face, no radar mast
build3(H){ const {mesh,m,siteboard,scaffold,face,group}=H; annex(H); shaft(H); towerDress(H); hoist(H); stairs(H); platform(H,{rails:0}); mount(H,{gunOn:0}); fuel(H);
  const AZ=face('z',A.z1); scaffold(AZ,A.x0+.5,-3.6,5.4,.3); siteboard(-8.0,5.6,0);
  const g=group(7.2,B.h+.78,3.2); g.rotation.y=-1.45; const r=mount(H,{par:g,y:-.95,elev:0}); g.scale.setScalar(.85); },
// 1 destroyed: deck torn off and tipped, gun mount thrown onto the wing, shaft top shattered, annex burnt out
destroyed1(H){ const {mesh,m,scorch,rubble,broken,face,group,at,GEO}=H; scorch(-11.2,11.2,-11.2,9.2);
  shaft(H,{burnt:1,top:16.4,core:9.5,cut:(i,u,y)=>y>9+6.5*Math.abs(Math.sin(i*1.7+u*3))});
  H.bx(A.x0,A.x1,0,.5,A.z0,A.z1,m.slab); H.bx(B.x0,B.x1,0,.5,B.z0,B.z1,m.slab);
  broken(face('z',A.z1),A.x0,B.x0,s=>5.6-Math.abs(s+3)*.35); broken(face('x',A.x1),A.z0,A.z1,s=>4.8); broken(face('z',A.z0+.45),A.x0,A.x1,s=>5.8-Math.max(0,s)*.25); broken(face('x',A.x0+.45),A.z0,A.z1,s=>5.2);
  broken(face('x',B.x1),B.z0,B.z1,s=>3.6-Math.abs(s-2)*.3); broken(face('z',B.z1),B.x0,B.x1,s=>3.4);
  stairs(H,{upto:.55,burnt:1}); hoist(H,{top:11,burnt:1}); fuel(H,{burnt:1});
  const p=group(-1.8,10.8,-1.4); p.rotation.set(.5,.3,-.3); const q=group(0,-PLY,0,p); platform(H,{burnt:1,rails:0,y:PLY,par:q}); 
  const g=group(-7.4,1.6,6.2); g.rotation.set(-.3,2.4,.5); mount(H,{par:g,y:-1.0,burnt:1,elev:-.2});
  rubble(-10.8,10.8,-10.8,9.0,2.0,170,{ember:.08}); rubble(A.x0,A.x1,A.z0,A.z1,2.6,80,{ember:.1});
  H.add(H.merge([at(GEO(1.4,.22,.06),-6.0,3.2,A.z1+.08,0,0,.2)]),m.team); },
// 2 destroyed: shaft stump, heap over the footprint, white radome shell on top of it
destroyed2(H){ const {m,scorch,rubble,group,broken,face}=H; scorch(-11.2,11.2,-11.2,9.2); shaft(H,{burnt:1,top:4.6,core:2.4,cut:(i,u,y)=>y>2.2+2.4*Math.abs(Math.sin(i*2.3+u*4))});
  broken(face('z',A.z1),A.x0,B.x0,s=>1.4); broken(face('x',B.x1),B.z0,B.z1,s=>1.2);
  rubble(-11,11,-11,9.0,2.4,260,{ember:.05}); rubble(A.x0,A.x1,A.z0,A.z1,2.8,90);
  const g=group(5.4,1.8,4.4); g.rotation.set(.4,.6,1.3); const Q=[H.at(H.cy(1.0,1.0,1.6,18),0,0,0),H.at(new H.THREE.SphereGeometry(1.0,18,8,0,2*Math.PI,0,Math.PI/2),0,.8,0)]; H.add(H.merge(Q),m.any,0,0,0,g).material=m.white; }
}); }
