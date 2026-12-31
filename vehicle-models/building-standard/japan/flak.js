// Japanese anti-aircraft emplacement (jp-flak), 2 × 2 tiles: the same plan as `flak`. Kept: the rotary cannon with its white radome high on a concrete
// tower (groups `mount`, `turret` with userData.part 'TR', `barrel` with 'E', empty `muzzle`, all unchanged), search radar mast on the platform corner,
// magazine block and loading wing at the foot, ammunition hoist up the sunny face, switchback stair up the shaded one, fuel tank.
// Japanese: the tower is fair-faced concrete with rows of form-tie holes and dark red lines; the radar mast is red and white; the foot buildings are
// charred black boards with white plaster under the eaves and black tiled skirt roofs, a net wall, dark red shutter, air conditioners and a water tank.
{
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

let C, flip;                                                 // the Japanese kit, set in build

registerBuilding({ id:'jp-flak', name:'Japanese Anti-aircraft Emplacement', role:'Rapid-fire air defence · 2 × 2 tiles', dist:80, ty:14.5, seed:577,
build(H){ C=JP(H); flip=C.flip; annex(H); shaft(H); hoist(H); stairs(H); platform(H); mount(H); radar(H); fuel(H); } });

const tri=(p,a,b,c,r)=>{ const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]; if(n[0]*r[0]+n[1]*r[1]+n[2]*r[2]<0) p.push(...a,...c,...b); else p.push(...a,...b,...c); };
const quad=(p,a,b,c,d,r)=>{ tri(p,a,b,c,r); tri(p,a,c,d,r); };
const geo=(THREE,p)=>{ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.computeVertexNormals(); return g; };
const nrm=(C,r)=>{ const a=[C[2][0]-C[0][0],C[2][1]-C[0][1],C[2][2]-C[0][2]],b=[C[3][0]-C[1][0],C[3][1]-C[1][1],C[3][2]-C[1][2]]; let n=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]; const l=Math.hypot(...n)||1; n=n.map(v=>v/l); if(n[0]*r[0]+n[1]*r[1]+n[2]*r[2]<0) n=n.map(v=>-v); return n; };
function plate4(THREE,L,C,r,off,q,k=.035){ const n=nrm(C,r),c=[0,1,2].map(i=>(C[0][i]+C[1][i]+C[2][i]+C[3][i])/4),I=C.map(P=>P.map((v,i)=>v+(c[i]-v)*k)),F=I.map(P=>P.map((v,i)=>v+n[i]*off)),B=I.map(P=>P.map((v,i)=>v-n[i]*.03)),p=[];
  quad(p,F[0],F[1],F[2],F[3],n); for(let i=0;i<4;i++){ const j=(i+1)%4; quad(p,B[i],B[j],F[j],F[i],[0,1,2].map(a=>(F[i][a]+F[j][a])/2-c[a])); } L.push([geo(THREE,p),q]); }
function loft(H,P,R,nu,nv,o={}){ const {THREE,shade,pick,add,merge,m}=H, L=[], core=[], off=o.off??.1, st=o.stagger??.5, cols=o.cols||H.CONC, sk=o.skip||(()=>0);
  for(let j=0;j<nv;j++){ const sh=(j%2)*st, v0=j/nv, v1=(j+1)/nv; for(let i=-1;i<nu;i++){ const a=Math.max(0,(i+sh)/nu), b=Math.min(1,(i+1+sh)/nu); if(b-a<.25/nu||sk((a+b)/2,(v0+v1)/2)) continue;
    plate4(THREE,L,[P(a,v0),P(b,v0),P(b,v1),P(a,v1)],R((a+b)/2,(v0+v1)/2),off+H.R()*(o.jit??.03),o.col?o.col(i,j):shade(pick(cols),o.var??.22),o.k??.035); } }
  if(o.core!==0) for(let i=0;i<nu;i++) for(let j=0;j<nv;j++){ if(sk((i+.5)/nu,(j+.5)/nv)) continue; quad(core,P(i/nu,j/nv),P((i+1)/nu,j/nv),P((i+1)/nu,(j+1)/nv),P(i/nu,(j+1)/nv),R((i+.5)/nu,(j+.5)/nv)); }
  if(core.length) add(geo(THREE,core),o.coreM||m.black,0,0,0,o.par||H.root); if(L.length) add(merge(L),o.mt||m.any,0,0,0,o.par||H.root); }
// surface of revolution between (r0,y0) and (r1,y1), angles a0..a1 (angle 0 = +X, PI/2 = +Z)
const rev=(cx,cz,r0,y0,r1,y1,a0,a1)=>[(u,v)=>{ const t=a0+(a1-a0)*u,r=r0+(r1-r0)*v; return [cx+Math.cos(t)*r,y0+(y1-y0)*v,cz+Math.sin(t)*r]; },(u,v)=>{ const t=a0+(a1-a0)*u; return [Math.cos(t)*(y1-y0),(r0-r1),Math.sin(t)*(y1-y0)]; }];
const bil=(A,B,C,D)=>(u,v)=>[0,1,2].map(i=>(A[i]*(1-u)+B[i]*u)*(1-v)+(D[i]*(1-u)+C[i]*u)*v);
// ---------- parts ----------
// fair-faced concrete shaft: big form panels with tie holes, two dark red lines
function shaft(H){ const {PI,m,mesh,shade,pick,at,GEO}=H, O=oct(TS,TC), L=[]; H.frustum(oct(TS-.12,TC-.05),oct(TS-.12,TC-.05),0,PLY,m.black);
  for(let i=0;i<8;i++){ const a=O[i],b=O[(i+1)%8], len=Math.hypot(b[0]-a[0],b[1]-a[1]), mid=[(a[0]+b[0])/2,0,(a[1]+b[1])/2], ml=Math.hypot(mid[0],mid[2]), t=-Math.atan2(b[1]-a[1],b[0]-a[0]), nu=Math.max(1,Math.round(len/2.2)), nv=11, P=(u,v,d=0)=>[a[0]+(b[0]-a[0])*u+mid[0]/ml*d,PLY*v,a[1]+(b[1]-a[1])*u+mid[2]/ml*d];
    loft(H,P,()=>mid,nu,nv,{cols:C.CONCJ,off:.12,var:.1,core:0,stagger:0,jit:.01,k:.018}); if(i%2===0) for(let k=0;k<nu*2;k++) for(let j=0;j<nv*2;j++) L.push([at(GEO(.17,.17,.05),...P((k+.5)/nu/2,(j+.5)/nv/2,.14),0,t,0),[62,62,60]]);
    [[7.3,.42],[8.0,.18],[14.6,.42],[15.3,.18]].forEach(([y,h])=>{ for(let k=0;k<nu;k++) L.push([at(GEO(len/nu-.05,h,.1),...P((k+.5)/nu,y/PLY,.17),0,t,0),shade(C.AKA,.1)]); }); }
  mesh(L); }
// stair tower: switchback flights with landings, white rails, steel posts
function stairs(H,{upto=1,burnt=0}={}){ const {bb,bg,mesh,shade,YEL}=H, L=[], top=PLY*upto, N=7, rise=PLY/N, xa=-2.0, xb=2.0, zm=(ST.z0+ST.z1)/2, G=burnt?[70,66,62]:[150,156,160], Y=burnt?[86,80,72]:[236,234,226];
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
// platform: octagonal steel deck on brackets, white rails, deck plates, fascia team band
function platform(H,{burnt=0,rails=1,y=PLY,par}={}){ const PP=par||H.root; const {plate,m,bb,bg,mesh,shade,pick,at,GEO,PI}=H, YEL=[236,234,226], O=oct(PR,PRC), L=[];
  H.frustum(O,O,y-.55,y-.05,burnt?m.rub:m.dark,PP);
  loft(H,(u,v)=>[-PR+2*PR*u,y,-PR+2*PR*v],()=>[0,1,0],7,7,{par:PP,cols:C.CONCJ,off:.05,var:.1,core:0,stagger:0,skip:(u,v)=>{ const x=Math.abs(-PR+2*PR*u),z=Math.abs(-PR+2*PR*v); return x+z>2*PR-PRC-.4; }});
  for(let i=0;i<8;i++){ const a=O[i],b=O[(i+1)%8], len=Math.hypot(b[0]-a[0],b[1]-a[1]), t=Math.atan2(b[1]-a[1],b[0]-a[0]), nx=(b[1]-a[1])/len, nz=-(b[0]-a[0])/len, sg=(a[0]+b[0])*nx+(a[1]+b[1])*nz>0?1:-1;
    const mx=(a[0]+b[0])/2+sg*nx*.04, mz=(a[1]+b[1])/2+sg*nz*.04;
    L.push([at(GEO(len,.5,.12),mx,y-.3,mz,0,-t,0),burnt?[50,48,46]:i%2?[214,216,212]:[226,228,224]]);
    if(rails&&!burnt){ const n=Math.max(1,Math.round(len/1.3)); for(let k=0;k<=n;k++){ const px=a[0]+(b[0]-a[0])*k/n-sg*nx*.12, pz=a[1]+(b[1]-a[1])*k/n-sg*nz*.12; L.push([bg([px,y,pz],[px,y+1.1,pz],.045,.045,4),YEL]); }
      for(const h of [.55,1.1]) L.push([bg([a[0]-sg*nx*.12,y+h,a[1]-sg*nz*.12],[b[0]-sg*nx*.12,y+h,b[1]-sg*nz*.12],.04,.04,4),YEL]); } }
  // brackets from the shaft to the deck edge
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]) for(const o of [-1.6,1.6]){ const ex=dx||o/1.6*1.6, ez=dz||o/1.6*1.6, sx=dx?dx*TS:o, sz=dz?dz*TS:o; const px=dx?dx*(PR-.4):o, pz=dz?dz*(PR-.4):o; L.push([bg([sx,y-4.2,sz],[px,y-.5,pz],.16,.16,4),burnt?[54,52,50]:[120,126,130]],[bg([sx,y-.6,sz],[px,y-.6,pz],.14,.14,4),burnt?[54,52,50]:[120,126,130]]); }
  H.add(H.merge(L),m.any,0,0,0,PP);
  if(!burnt){ const T=[]; for(let i=0;i<8;i++){ if(i%2) continue; const a=O[i],b=O[(i+1)%8], len=Math.hypot(b[0]-a[0],b[1]-a[1]), t=Math.atan2(b[1]-a[1],b[0]-a[0]), nx=(b[1]-a[1])/len, nz=-(b[0]-a[0])/len, sg=(a[0]+b[0])*nx+(a[1]+b[1])*nz>0?1:-1, n=Math.max(1,Math.round(len/1.2));
    for(let k=0;k<n;k++){ const f=(k+.5)/n; T.push(at(GEO(len/n-.15,.22,.05),a[0]+(b[0]-a[0])*f+sg*nx*.11,y-.3,a[1]+(b[1]-a[1])*f+sg*nz*.11,0,-t,0)); } } H.add(H.merge(T),m.team); } }
// search radar on a red and white lattice mast on the platform corner
function radar(H){ const {at,GEO,cy,m,add}=H, [x,z]=RM, L=[]; C.redmast(x,z,PLY,RMH,.62,.3,{n:6,bow:1.2,r:.13,stripes:1});
  L.push([at(GEO(.9,.12,.9),x,RMH,z),[96,100,104]],[at(cy(.3,.34,.5,10),x,RMH+.3,z),[110,114,118]],[at(GEO(.5,.25,3.6),x,RMH+.68,z,0,.6,0),[180,184,186]],[at(GEO(.14,1.1,3.5),x+.2*Math.cos(.6),RMH+1.2,z-.2*Math.sin(.6),0,.6,0),[232,232,228]]);
  add(H.merge(L),m.any); add(cy(.55,.55,.7,8),m.team,x,RMH-1.4,z); add(new H.THREE.SphereGeometry(.2,8,6),m.lamp,x,RMH+1.95,z); }
// magazine block and loading wing: charred boards, white plaster under black tiled eaves, flat decks with kit
function annex(H){ const {face,m,mesh,bb,hazard,shutter,block}=H, L=[],Q=[], a={x0:A.x0+.6,x1:A.x1-.6,z0:A.z0+.6,z1:A.z1}, b={x0:B.x0,x1:B.x1-.6,z0:B.z0-.6,z1:B.z1-.6}, AX=face('x',a.x1), AZ=face('z',a.z1), BX=face('x',b.x1), BZ=face('z',b.z1), lamp=(F,s,y)=>{ F.bb(L,s-.35,s+.35,y,y+.25,0,.8,DK2); F.bb(Q,s-.28,s+.28,y-.1,y,.1,.72,[255,226,160]); }, DK2=[52,60,66];
  block(a.x0,a.x1,a.z0,a.z1,0,A.h,m.black); block(b.x0,b.x1,b.z0,b.z1,0,B.h,m.black);
  const two=(F,s0,s1,h,y,hs=[],y0=0)=>{ C.wall(F,s0,s1,y0,y,'yaki',{holes:hs}); C.wall(F,s0,s1,y,h,'plaster',{holes:hs}); };
  const d=C.irondoors(AZ,-8.5,1.6,2.5,{}), hz=[d,C.koshi(AZ,-6.6,-4.2,1.5,3.1)]; two(AZ,a.x0,B.x0,A.h,4.0,hz); two(AX,a.z0,a.z1,A.h,4.0,[C.koshi(AX,-9.4,-7.2,1.5,3.1)]); two(flip(face('x',a.x0)),a.z0,a.z1,A.h,4.0); two(flip(face('z',a.z0)),a.x0,a.x1,A.h,4.0);
  const door=[-1.5,2.7,0,3.4]; shutter(BX,door[0],door[1],.1,door[3],[142,52,44]); hazard(BX,door[0]-.45,door[0],0,door[3],0,.4,1); hazard(BX,door[1],door[1]+.45,0,door[3],0,.4,1); C.namako(BZ,b.x0,b.x1,.02,2.4,{p:1.2,w:.2}); C.wall(BZ,b.x0,b.x1,2.4,B.h,'plaster',{holes:[C.mado(BZ,[5.7,8.6],[3.05],1.7,.8)].flat()}); two(BX,b.z0,b.z1,B.h,2.9,[[door[0]-.45,door[1]+.45,0,3.5],C.koshi(BX,4.4,7.6,1.3,2.6)]); two(flip(face('x',b.x0)),A.z1,b.z1,B.h,2.9);
  const ya=C.tileroof({...a,y:A.h,h:.9,run:.9,over:.85,kind:'skirt',cols:C.KURO,tw:.7,th:.6}).top, yb=C.tileroof({...b,z0:A.z1+.3,y:B.h,h:.85,run:.85,over:.8,kind:'skirt',cols:C.KURO,tw:.7,th:.6}).top;
  C.watertank(-7.6,ya,-7.6,{w:2.8,d:2.2,h:1.8,leg:1.2}); C.acroof(-3.0,ya,-8.0,3,{ax:'x',k:1.2}); C.acroof(6.6,ya,-7.4,3,{k:1.2}); C.acroof(7.2,yb,5.6,2,{ax:'x',k:1.15}); C.rwstack(9.2,-.8,B.h+5.2,.5,{y0:B.h,bands:3,bh:1.2,team:0});
  lamp(BX,-2.6,2.7); lamp(BX,3.6,3.0); lamp(AZ,-8.5,3.2); mesh(L); mesh(Q,m.sign); }
// ammunition hoist: slim shaft in ribbed white siding up the sunny face, dark red line down its middle, loading door at the wing roof
function hoist(H){ const {face,m,mesh,bx}=H, top=PLY-.6, L=[], F=face('x',HO.x1); bx(HO.x0,HO.x1,B.h,top,HO.z0,HO.z1,m.slab); C.wall(F,HO.z0,HO.z1,B.h,top,'siding',{}); C.wall(face('z',HO.z1),HO.x0,HO.x1,B.h,top,'siding',{}); C.wall(flip(face('z',HO.z0)),HO.x0,HO.x1,B.h,top,'siding',{}); F.bb(L,-.8,.8,B.h+.9,B.h+2.7,.1,.25,[90,96,100]); for(let y=B.h+4;y<top-1;y+=2.4) F.bb(L,-.14,.14,y,y+1.9,.05,.22,C.AKA); mesh(L); }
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

}
