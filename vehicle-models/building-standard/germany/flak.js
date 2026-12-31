// German anti-aircraft emplacement (de-flak), 2 × 2 tiles: the same plan as `flak`. Kept: tall shaft with the gun platform, the gun mount (groups `mount`, `turret`
// userData.part 'TR', `barrel` 'E', empty `muzzle`, barrels along +X raised .32 rad), search radar mast, ammunition hoist, switchback stair, magazine block, wing with
// one door, fuel tank in its bund.
// German: a northern brick tower. Dark clinker with green glazed courses, tall cream blind arches in every face and cream corbel arches under the deck, the
// magazine block between two stepped gables with solar rows on its flat roof, a round ammunition turret with a slate cone at the corner of the wing.
{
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
// ---------- every number (metres): the same as `flak` ----------
const TS=3.1, TC=.8, PLY=20.2, PR=5.4, PRC=1.5, SC=1.35;              // tower half size and chamfer, platform deck top, platform half size and chamfer
const A={x0:-11.2,x1:11.2,z0:-11.2,z1:-3.6,h:6.2};          // magazine block behind the tower
const B={x0:3.7,x1:11.2,z0:-3.6,z1:9.4,h:4.3};              // generator and loading wing on the sunny side
const ST={x0:-3.0,x1:3.0,z0:3.35,z1:5.75};                   // switchback stair on the shaded face
const HO={x0:3.1,x1:4.6,z0:-1.2,z1:1.2};                     // ammunition hoist shaft up the sunny face
const MOUNT=1.55, TRY=PLY+MOUNT*SC, EY=2.35, ELEV=.32;          // fixed cabinet height, turret pivot height, trunnion height in turret, rest elevation
const TIP=[4.75,.55,0];                                      // muzzle in barrel space
const RM=[-4.3,-4.3], RMH=28.5;                              // search radar mast on the platform corner
const oct=(h,c)=>[[h,-h+c],[h,h-c],[h-c,h],[-h+c,h],[-h,h-c],[-h,-h+c],[-h+c,-h],[h-c,-h]];
const MG=[[104,116,84],[96,108,78],[112,124,92],[118,86,62]], WH=[[236,236,232],[228,229,226],[242,242,238]];

const RTX=9.15, RTZ=7.2, RTR=1.95, RTH=7.0;                 // round ammunition turret at the corner of the wing
const DK=[52,56,60], LT=[255,226,160];
// eight brick faces: [plane, half width]; the four broad ones first
const faces=C=>[0,1,2,3].map(i=>[C.facet(0,0,TS,i*Math.PI/2),TS-TC]).concat([0,1,2,3].map(i=>[C.facet(0,0,(2*TS-TC)/Math.SQRT2,(i+.5)*Math.PI/2),TC/Math.SQRT2]));
function shaft(H,C){ const {m,mesh,shade}=H, KL=C.KLINKER, CR=C.CREMEF, L=[]; H.frustum(oct(TS-.05,TC),oct(TS-.05,TC),0,PLY-.5,m.black);
  faces(C).forEach(([F,w],i)=>{ C.wall(F,-w-(i<4?0:.08),w+(i<4?0:.08),0,1.2,'tuff',{k:.8}); C.wall(F,-w-(i<4?0:.08),w+(i<4?0:.08),1.2,PLY-1.4,'klinker',{bands:[7.0,13.2]}); if(i<4){ C.blenden(F,[[-1.05,7.6],[1.05,7.6],[-1.05,13.7],[1.05,13.7]],1.25,4.5,{win:1.3,cols:CR,ring:C.ZIEGEL}); if(i) C.blenden(F,[[-1.05,1.8],[1.05,1.8]],1.25,4.4,{win:1.2,cols:CR,ring:C.ZIEGEL}); } });
  const T=[]; faces(C).slice(0,4).forEach(([F,w])=>{ for(let k=0;k<4;k++){ const e=2*w/4; F.bb(T,-w+k*e+.06,-w+(k+1)*e-.06,PLY-1.55,PLY-1.2,.1,.24,[1,1,1]); } }); H.add(H.merge(T.map(e=>e[0])),m.team); }
// stair tower: switchback flights with landings, yellow rails, steel posts
function stairs(H,{upto=1,burnt=0}={}){ const {bb,bg,mesh,shade,YEL}=H, L=[], top=PLY*upto, N=7, rise=PLY/N, xa=-2.0, xb=2.0, zm=(ST.z0+ST.z1)/2, G=[70,76,80], Y=YEL;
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
// platform: brick deck on cream corbel arches, low battlements with cream caps, paving
function platform(H,C){ const {m,mesh,shade,pick,at,GEO,PI}=H, O=oct(PR,PRC), L=[], y=PLY, KL=C.KLINKER, CR=C.CREMEF;
  H.frustum(oct(TS,TC),oct(PR-.15,PRC),y-2.6,y-.9,m.black); H.frustum(O,O,y-1,y-.05,m.dark); loft(H,(u,v)=>[-PR+2*PR*u,y,-PR+2*PR*v],()=>[0,1,0],7,7,{cols:C.QUADER,off:.05,var:.14,core:0,stagger:0,skip:(u,v)=>Math.abs(-PR+2*PR*u)+Math.abs(-PR+2*PR*v)>2*PR-PRC-.4});
  [0,1,2,3].flatMap(i=>[[C.facet(0,0,PR,i*PI/2),PR-PRC],[C.facet(0,0,(2*PR-PRC)/Math.SQRT2,(i+.5)*PI/2),PRC/Math.SQRT2]]).forEach(([F,w],i)=>{ C.wall(F,-w,w,y-1,y,'klinker',{}); F.bb(L,-w-.05,w+.05,y-1.15,y-.98,-.3,.24,shade(CR[1],.06)); const n=Math.max(1,Math.round(2*w/1.1)),e=2*w/n; for(let k=0;k<=n;k++) for(let j=0;j<3;j++) F.bb(L,-w+k*e-.17,-w+k*e+.17,y-1.15-(j+1)*.5,y-1.15-j*.5,-2.1+j*.0,-.1-j*.55,shade(pick(j===2?CR:KL),.15));
    F.bb(L,-w,w,y,y+.55,-.42,.06,shade(KL[2],.2)); const q=Math.max(1,Math.round(w/.95)),g=2*w/(q+ (q>1?-.5:0)); for(let k=0;k<q;k++){ const a=q===1?-w:-w+k*g,b=q===1?w:a+g/2; F.bb(L,a,b,y+.55,y+1.15,-.42,.06,shade(pick(KL),.2)); F.bb(L,a-.06,b+.06,y+1.15,y+1.32,-.5,.16,shade(CR[2],.05)); } });
  mesh(L); }
// search radar mast on the platform corner
function radar(H,{burnt=0}={}){ const {lattice,mesh,at,GEO,cy,m,add}=H, [x,z]=RM, L=[]; lattice(L,[x,PLY,z],[x,RMH,z],[1,0,0],[0,0,1],.32,burnt?[90,86,82]:[206,210,212],.08);
  L.push([at(GEO(.9,.12,.9),x,RMH,z),[96,100,104]],[at(cy(.3,.34,.5,10),x,RMH+.3,z),[110,114,118]],[at(GEO(.5,.25,3.6),x,RMH+.68,z,0,.6,0),[180,184,186]],[at(GEO(.14,1.1,3.5),x+.2*Math.cos(.6),RMH+1.2,z-.2*Math.sin(.6),0,.6,0),[214,216,214]]);
  add(H.merge(L),m.any); if(!burnt){ add(cy(.55,.55,1.0,8),m.team,x,RMH-1.6,z); add(new H.THREE.SphereGeometry(.2,8,6),m.lamp,x,RMH+1.95,z); } }
// magazine block between stepped gables, wing with its door, round turret at the corner
function annex(H,C){ const {face,flat,trim,bx,m,mesh,bb,shade,unit,PI}=H, {flip}=C, KL=C.KLINKER, CR=C.CREMEF, L=[], Q=[];
  const AX=face('x',A.x1), AX2=flip(face('x',A.x0)), AZ=face('z',A.z1), AZ2=flip(face('z',A.z0)), BX=face('x',B.x1), BZ=face('z',B.z1), o={rahmen:C.ZIEGEL[2],style:'seg',k:.7,warm:.3};
  bx(A.x0,A.x1,0,A.h,A.z0,A.z1,m.slab); bx(B.x0,B.x1,0,B.h,B.z0,RTZ-1,m.slab); bx(B.x0,RTX-1,0,B.h,B.z0,B.z1,m.slab);
  const wa=(F,a,b,h,ho,bands=[1.3,h-1.3])=>{ C.wall(F,a,b,0,.8,'tuff',{k:.75,holes:ho}); C.wall(F,a,b,.8,h,'klinker',{bands,holes:ho}); C.bogenfries(F,a,b,h+.05,{h:.75,w:.8,d:.28,q:KL[2],q2:CR[1]}); };
  { const P=[[-6.2,3],[-3.9,3]], P2=[[-9.4,3],[-5.4,3]]; C.fenster(AZ,P,1.1,1.6,o); const d=C.torbogen(AZ,-8.9,1.4,2.7,{cols:C.QUADER}); wa(AZ,A.x0,B.x0,A.h,[...C.holes(P,1.1,1.6),d]); C.fenster(AX,P2,1.1,1.6,o); wa(AX,A.z0,A.z1,A.h,C.holes(P2,1.1,1.6)); wa(AX2,A.z0,A.z1,A.h,[]); wa(AZ2,A.x0,A.x1,A.h,[]); }
  flat(A.x0+.6,A.x1-.6,A.z0,A.z1,A.h,{p:.55,o:.2}); [AX,AX2].forEach(F=>C.giebel(F,A.z0,A.z1,A.h,A.h+5.6,{n:3,win:1.4,t:.65,bands:[A.h+.9]})); C.pvreihen(-9.8,-3.4,-10.4,-4.4,A.h+.12,{step:2.1,d:1.5,w:1.1}); C.pvreihen(3.6,9.6,-10.4,-4.4,A.h+.12,{step:2.1,d:1.5,w:1.1}); trim(AX,A.z0,A.z1,A.h+.02,.36); trim(AZ,A.x0,-TS,A.h-.95,.36);
  const door=[-1.5,3.6,0,3.7]; H.shutter(BX,door[0],door[1],.1,door[3],C.MOOS); H.hazard(BX,door[0]-.5,door[0],0,door[3]+.1,0,.5,1); H.hazard(BX,door[1],door[1]+.5,0,door[3]+.1,0,.5,1); wa(BX,B.z0,RTZ-1.4,B.h,[[door[0]-.5,door[1]+.5,0,door[3]+.2]],[B.h-1]); { const P=[[5.6,2.3]]; C.fenster(BZ,P,1.2,1.5,o); wa(BZ,B.x0,RTX-1.4,B.h,C.holes(P,1.2,1.5),[1.3]); } C.wall(flip(face('x',B.x0)),B.z0,B.z1,0,B.h,'klinker',{});
  flat(B.x0,B.x1,B.z0,RTZ-1.2,B.h,{p:.5,o:.2}); flat(B.x0,RTX-1.2,RTZ-1.8,B.z1,B.h,{p:.5,o:.2}); trim(BX,B.z0,RTZ-1.6,B.h+.25,.36); trim(BZ,B.x0,RTX-1.7,B.h+.25,.36);
  // turret: clinker rings between cream bands, corbels, slate cone
  { const R=[]; C.rundturm(RTX,RTZ,RTR+.12,0,.9,{cols:C.TUFF,h:.45,len:1}); C.rundturm(RTX,RTZ,RTR,.8,RTH,{cols:KL,h:.44,len:.95,slits:[[.1,2.6],[.85,2.6],[1.6,2.6],[.45,5.4],[1.25,5.4],[-.4,5.4]].map(([a,y])=>[a,y,.6,1.4])}); [3.9,RTH-.1].forEach(y=>C.ringbox(R,RTX,RTZ,y,RTR-.04,{h:.36,d:.26,n:16,q:CR[1]})); mesh(R); C.kegel(RTX,RTZ,RTH+.2,RTR+.38,4.9,{mat:'schiefer',n:18,fine:.8,ball:.7}); }
  unit(6.2,B.h+.12,2.0,2.2,1.1,2.4,1); C.schlot(9.4,-1.6,B.h+5.6,.5,{band:0});
  [[BX,-2.6,3.2],[AZ,-8.9,3.6]].forEach(([F,s,y])=>{ F.bb(L,s-.35,s+.35,y,y+.25,0,.8,DK); F.bb(Q,s-.28,s+.28,y-.1,y,.1,.72,LT); }); mesh(L); mesh(Q,m.sign); }
// hoist: black steel frame with brick fields up the sunny face
function hoist(H,C){ const {face,bx,m,mesh}=H, top=PLY-2.6; bx(HO.x0-.3,HO.x1-.1,B.h,top,HO.z0,HO.z1,m.slab); [[face('x',HO.x1-.08),HO.z0,HO.z1],[face('z',HO.z1),HO.x0,HO.x1],[C.flip(face('z',HO.z0)),HO.x0,HO.x1]].forEach(([F,a,b],i)=>C.stahlfach(F,a,b,B.h,top,{nx:i?1:2,ny:7,cell:(q,j)=>i===0&&j%2?'g':'b'})); const L=[]; H.bb(L,HO.x0-.3,HO.x1+.15,top,top+.25,HO.z0-.2,HO.z1+.2,C.CREMEF[1]); mesh(L); }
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

registerBuilding({ id:'de-flak', name:'German Anti-aircraft Emplacement', role:'Rapid-fire air defence · 2 × 2 tiles', dist:80, ty:14.5, seed:577,
build(H){ const C=DE(H); annex(H,C); shaft(H,C); hoist(H,C); stairs(H); platform(H,C); mount(H); radar(H); fuel(H); } });
}
