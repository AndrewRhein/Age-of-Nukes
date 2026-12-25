// Israeli anti-aircraft emplacement (il-flak), 2 × 2 tiles: the same plan as `flak`. Kept: the gun high on its tower, the octagonal deck with rails,
// the switchback stair on the shaded face, the hoist on the sunny face, the magazine block, the loading wing, the search radar mast, the fuel tank.
// Israeli: a tower of warm sand concrete, annexes in golden stone with flat white-edged roofs and solar water heaters, hooded windows, the board נ"מ
// (anti-aircraft), and a sand-grey twin 20 mm mount: long barrels with round drum magazines on top, splayed shields, a four-tube missile pod, a sensor head.
// MOVING PARTS ARE THE SAME AS `flak`: `mount` scaled SC at (0,PLY,0), `turret` (userData.part 'TR') at (0,MOUNT,0) in it turns about Y, `barrel` ('E')
// at (0,EY,0) elevates about Z (rest ELEV), the empty `muzzle` is at TIP, midway between the two barrels. Never change these without the US file. Kept under 16000 triangles.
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
const TANQ=[[186,176,142],[177,167,134],[195,185,152]], TAN2=[[160,150,118],[151,141,110]], STL=[84,80,66];                 // sand-grey paint, its darker shade, bare steel
const CRC=[[228,208,168],[218,197,156],[236,218,182],[208,187,147]], CRM=[232,222,198], IRN=[128,120,98], RAILC=[224,170,40];
const RK=H=>H.ilKit||(H.ilKit=IL(H));

// concrete shaft: precast panels on the four faces and the chamfers. top limits the height, cut(u,y) knocks panels out
function shaft(H,{top=PLY,burnt=0,cut,core}={}){ const {PI,m,BURNT}=H, cols=burnt?RK(H).soot(CRC):CRC, O=oct(TS,TC);
  H.frustum(oct(TS-.12,TC-.05),oct(TS-.12,TC-.05),0,core||top,m.black);
  for(let i=0;i<8;i++){ const a=O[i],b=O[(i+1)%8], len=Math.hypot(b[0]-a[0],b[1]-a[1]), mid=[(a[0]+b[0])/2,0,(a[1]+b[1])/2], nv=Math.max(1,Math.round(top/1.55));
    const P=(u,v)=>[a[0]+(b[0]-a[0])*u,top*v,a[1]+(b[1]-a[1])*u];
    loft(H,P,()=>mid,Math.max(1,Math.round(len/1.4)),nv,{cols:i%2&&!burnt?[CRM,[222,212,186]]:cols,off:i%2?.22:.12,var:.14,core:0,mt:burnt?m.any:m._fkshaft||(m._fkshaft=m.W(0xffffff,{vc:1,gain:1.25,amt:.45,occ:.3})),skip:cut?((u,v)=>cut(i,u,v*top)):undefined}); } }
// stair tower: switchback flights with landings, yellow rails, steel posts
function stairs(H,{upto=1,burnt=0}={}){ const {bb,bg,mesh,shade,YEL}=H, L=[], top=PLY*upto, N=7, rise=PLY/N, xa=-2.0, xb=2.0, zm=(ST.z0+ST.z1)/2, G=burnt?[70,66,62]:IRN, Y=burnt?[86,80,72]:RAILC;
  for(const x of [ST.x0,ST.x1]) for(const z of [ST.z0,ST.z1]) bb(L,x-.09,x+.09,0,top+1.0*(upto>=1),z-.09,z+.09,G);
  for(let f=0;f<N;f++){ const y0=f*rise, y1=y0+rise; if(y1>top+.01) break; const up=f%2===0, z0=up?ST.z0:zm, z1=up?zm:ST.z1, x0=up?xa:xb, x1=up?xb:xa;
    for(const z of [z0+.06,z1-.06]) L.push([bg([x0,y0,z],[x1,y1,z],.07,.07,4),G]);
    for(let k=1;k<8;k++){ const t=k/8; bb(L,x0+(x1-x0)*t-.15,x0+(x1-x0)*t+.15,y0+rise*t-.04,y0+rise*t,z0+.1,z1-.1,G); }
    const zo=up?z0+.02:z1-.02; L.push([bg([x0,y0+1.0,zo],[x1,y1+1.0,zo],.04,.04,4),Y]);
    const xl=up?xb:xa; bb(L,Math.min(xl,xl+(up?1:-1)*1.0),Math.max(xl,xl+(up?1:-1)*1.0),y1-.1,y1,ST.z0,ST.z1,G);
    for(const h of [.5,1.0]) bb(L,xl+(up?.95:-1.05),xl+(up?1.05:-.95),y1+h-.05,y1+h+.03,ST.z0,ST.z1,Y); bb(L,xl+(up?.95:-1.05),xl+(up?1.05:-.95),y1,y1+1.03,ST.z1-.08,ST.z1,Y); }
  for(let y=2.9;y<top;y+=rise) bb(L,-2.4,2.4,y-.2,y-.05,3.1,ST.z0,G);
  mesh(L); }
// the gun mount: fixed pedestal cabinet, turning open mount with splayed shields, elevating twin 20 mm guns with drum magazines and a missile pod
function mount(H,{par,burnt=0,y=PLY,gunOn=1,elev=ELEV}={}){ const {group,add,merge,m,shade,pick,at,GEO,cy,PI,bg,THREE}=H, MO=group(0,y,0,par||H.root); MO.name='mount'; MO.scale.setScalar(SC); y=0; const P=MO, L=[];
  const dim=q=>burnt?q.map(v=>v*.42+14):q, g=()=>shade(dim(pick(TANQ)),.08), b=()=>shade(dim(pick(TAN2)),.08), k=()=>shade(dim(STL),.08), DK=dim([56,54,48]), GY=dim([206,198,174]);
  // fixed cabinet: chamfered concrete-coloured steel box with doors
  add(cy(2.05,2.25,MOUNT-.12,8),burnt?m.rub:m.dark,0,(MOUNT-.12)/2,0,P).rotation.y=PI/8;
  for(let i=0;i<8;i++){ const t=i/8*2*PI, r=2.0; L.push([at(GEO(.1,MOUNT-.25,1.58),Math.cos(t)*r,(MOUNT-.1)/2,Math.sin(t)*r,0,-t,.1),shade(GY,.08)]); if(i<3||i===7) L.push([at(GEO(.08,.85,.8),Math.cos(t)*(r+.07),.62,Math.sin(t)*(r+.07),0,-t,.1),shade(GY.map(v=>v*.84),.06)]); }
  L.push([at(cy(1.98,1.98,.12,20),0,MOUNT-.06,0),dim([128,122,102])]); add(merge(L),m.any,0,0,0,P);
  if(!burnt){ const B=[]; for(let i=0;i<8;i++){ const t=i/8*2*PI; B.push(at(GEO(.06,.17,1.3),Math.cos(t)*2.03,1.32,Math.sin(t)*2.03,0,-t,0)); } add(merge(B),m.team,0,0,0,P); }
  if(!gunOn) return null;
  const T=group(0,MOUNT,0,P); T.name='turret'; T.userData.part='TR';
  const Q0=[]; Q0.push([at(cy(1.85,1.9,.18,20),0,.09,0),dim([120,112,90])],[at(cy(.8,1.05,.9,12),0,.6,0),k()]);
  // cradle arms, gunner's tub at the back with its seat, two splayed armour shields each side of the guns
  for(const s of [-1,1]){ Q0.push([at(GEO(1.3,1.7,.2),-.1,1.62,s*1.12),b()],[at(GEO(.9,.7,.24),-.1,2.2,s*1.13),g()],[at(cy(.42,.42,.34,12),0,EY,s*1.12,PI/2),k()]); plate4(THREE,Q0,[[1.35,.35,s*.35],[1.05,.35,s*1.75],[.75,2.05,s*1.7],[1.0,2.05,s*.35]],[1,.3,0],.1,g(),.02); plate4(THREE,Q0,[[1.05,.35,s*1.75],[.3,.45,s*2.3],[.15,1.85,s*2.15],[.75,2.05,s*1.7]],[.7,.2,s],.1,b(),.02); Q0.push([at(GEO(.9,.9,.1),-1.35,.85,s*.85,0,s*.2,0),g()]); }
  Q0.push([at(GEO(1.9,.5,1.7),.05,.75,0),b()],[at(GEO(.12,1.0,1.5),-1.85,.85,0),g()],[at(GEO(.6,.16,.7),-1.25,.75,0),k()],[at(GEO(.14,.8,.66),-1.55,1.15,0),k()],[at(GEO(1.0,.1,1.7),-1.3,.4,0),b()]);
  add(merge(Q0),m.any,0,0,0,T);
  const E=group(0,EY,0,T); E.name='barrel'; E.userData.part='E'; E.rotation.z=elev;
  const Q=[], X=(r0,r1,x0,x1,yy,z,q,s=10)=>Q.push([at(cy(r1,r0,x1-x0,s),(x0+x1)/2,yy,z,0,0,-PI/2),q]);
  Q.push([at(GEO(1.7,.42,2.0),-.1,.05,0),k()],[at(cy(.18,.18,3.0,8),0,0,0,PI/2),DK],[at(GEO(1.5,.12,1.9),-.1,.3,0),b()]);
  for(const s of [-1,1]){ const z=s*.62;
    // receiver, big round drum magazine on top, stepped barrel in a recoil sleeve, flash cone ending at the muzzle point
    Q.push([at(GEO(2.5,.46,.44),-.5,.55,z),g()],[at(cy(.66,.66,.44,14),-.35,1.2,z,PI/2),b()],[at(cy(.5,.5,.5,12),-.35,1.2,z,PI/2),g()],[at(cy(.16,.16,.56,8),-.35,1.2,z,PI/2),k()],[at(GEO(.5,.34,.3),-1.9,.55,z),k()]);
    X(.24,.22,.75,1.9,.55,z,k()); X(.15,.12,1.9,4.3,.55,z,DK); for(const x of [2.2,2.75,3.3]) X(.18,.18,x,x+.14,.55,z,GY,8); X(.12,.22,4.25,4.72,.55,z,DK); X(.15,.15,4.71,4.75,.55,z,dim([14,14,14]),8); }
  // four-tube missile pod on the sunny cheek, sensor ball with two eyes on the other, a small flat tracking radar between
  Q.push([at(GEO(.9,.24,.6),-.1,.35,1.55),k()]); for(const u of [0,1]) for(const v of [0,1]){ Q.push([at(GEO(2.3,.42,.42),.1,.48+u*.46,1.68+v*.46),(u+v)%2?g():b()],[at(GEO(.06,.32,.32),1.27,.48+u*.46,1.68+v*.46),dim([44,42,36])]); } for(const x of [-.8,.9]) Q.push([at(GEO(.14,1.02,1.02),x,.71,1.91),k()]);
  Q.push([at(GEO(.5,.5,.4),-.05,.35,-1.5),k()],[at(cy(.46,.46,.7,14),-.05,.85,-1.75),g()],[at(cy(.36,.46,.2,14),-.05,1.29,-1.75),b()],[at(GEO(.1,.3,.24),.42,.92,-1.6),dim([60,110,122])],[at(GEO(.1,.22,.2),.42,.92,-1.93),dim([40,60,66])]);
  if(burnt) Q.forEach(e=>e[1]=shade(e[1],.25));
  add(merge(Q),m.any,0,0,0,E);
  if(!burnt){ const B=[]; for(const s of [-1,1]) B.push(at(GEO(.3,.5,.48),.45,.55,s*.62)); B.push(at(GEO(.3,.98,.98),.35,.71,1.91)); add(merge(B),m.team,0,0,0,E); }
  const tip=new THREE.Object3D(); tip.name='muzzle'; tip.position.set(...TIP); E.add(tip);
  return {T,E}; }
// platform: octagonal steel deck on brackets, yellow rails, deck plates, fascia team band
function platform(H,{burnt=0,rails=1,y=PLY,par}={}){ const PP=par||H.root; const {plate,m,bb,bg,mesh,shade,pick,at,GEO,YEL,PI}=H, O=oct(PR,PRC), L=[];
  H.frustum(O,O,y-.55,y-.05,burnt?m.rub:m.dark,PP);
  loft(H,(u,v)=>[-PR+2*PR*u,y,-PR+2*PR*v],()=>[0,1,0],7,7,{par:PP,cols:burnt?H.BURNT:[[170,162,140],[180,172,150],[160,152,131]],off:.05,var:.1,core:0,stagger:0,skip:(u,v)=>{ const x=Math.abs(-PR+2*PR*u),z=Math.abs(-PR+2*PR*v); return x+z>2*PR-PRC-.4; }});
  for(let i=0;i<8;i++){ const a=O[i],b=O[(i+1)%8], len=Math.hypot(b[0]-a[0],b[1]-a[1]), t=Math.atan2(b[1]-a[1],b[0]-a[0]), nx=(b[1]-a[1])/len, nz=-(b[0]-a[0])/len, sg=(a[0]+b[0])*nx+(a[1]+b[1])*nz>0?1:-1;
    const mx=(a[0]+b[0])/2+sg*nx*.04, mz=(a[1]+b[1])/2+sg*nz*.04;
    L.push([at(GEO(len,.5,.12),mx,y-.3,mz,0,-t,0),burnt?[50,48,46]:IRN]);
    if(rails&&!burnt){ const n=Math.max(1,Math.round(len/1.3)); for(let k=0;k<=n;k++){ const px=a[0]+(b[0]-a[0])*k/n-sg*nx*.12, pz=a[1]+(b[1]-a[1])*k/n-sg*nz*.12; L.push([bg([px,y,pz],[px,y+1.1,pz],.05,.05,4),RAILC]); }
      for(const h of [.55,1.1]) L.push([bg([a[0]-sg*nx*.12,y+h,a[1]-sg*nz*.12],[b[0]-sg*nx*.12,y+h,b[1]-sg*nz*.12],.045,.045,4),RAILC]); } }
  // brackets from the shaft to the deck edge
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]) for(const o of [-1.6,1.6]){ const ex=dx||o/1.6*1.6, ez=dz||o/1.6*1.6, sx=dx?dx*TS:o, sz=dz?dz*TS:o; const px=dx?dx*(PR-.4):o, pz=dz?dz*(PR-.4):o; L.push([bg([sx,y-4.2,sz],[px,y-.5,pz],.19,.19,4),burnt?[54,52,50]:IRN],[bg([sx,y-.6,sz],[px,y-.6,pz],.14,.14,4),burnt?[54,52,50]:IRN]); }
  H.add(H.merge(L),m.any,0,0,0,PP);
  if(!burnt){ const T=[]; for(let i=0;i<8;i++){ if(i%2) continue; const a=O[i],b=O[(i+1)%8], len=Math.hypot(b[0]-a[0],b[1]-a[1]), t=Math.atan2(b[1]-a[1],b[0]-a[0]), nx=(b[1]-a[1])/len, nz=-(b[0]-a[0])/len, sg=(a[0]+b[0])*nx+(a[1]+b[1])*nz>0?1:-1, n=Math.max(1,Math.round(len/1.2));
    for(let k=0;k<n;k++){ const f=(k+.5)/n; T.push(at(GEO(len/n-.15,.22,.05),a[0]+(b[0]-a[0])*f+sg*nx*.11,y-.3,a[1]+(b[1]-a[1])*f+sg*nz*.11,0,-t,0)); } } H.add(H.merge(T),m.team); } }
// search radar mast on the platform corner
function radar(H,{burnt=0}={}){ const {lattice,mesh,at,GEO,cy,m,add}=H, [x,z]=RM, L=[]; L.push([at(cy(.2,.3,RMH-PLY,8),x,(PLY+RMH)/2,z),burnt?[90,86,82]:[222,214,192]]); [.3,.62].forEach(f=>L.push([at(cy(.36,.36,.16,8),x,PLY+(RMH-PLY)*f,z),IRN])); [[1,0],[0,1],[-1,0],[0,-1]].forEach(([a,b])=>L.push([H.bg([x+a*1.0,PLY,z+b*1.0],[x+a*.2,PLY+2.4,z+b*.2],.07,.07,4),IRN]));
  L.push([at(GEO(.9,.12,.9),x,RMH,z),[96,100,104]],[at(cy(.3,.34,.5,10),x,RMH+.3,z),[110,114,118]],[at(GEO(.5,.25,3.6),x,RMH+.68,z,0,.6,0),[180,184,186]],[at(GEO(.14,1.1,3.5),x+.2*Math.cos(.6),RMH+1.2,z-.2*Math.sin(.6),0,.6,0),[226,220,202]]);
  add(H.merge(L),m.any); if(!burnt){ add(cy(.55,.55,1.0,8),m.team,x,RMH-1.6,z); add(new H.THREE.SphereGeometry(.2,8,6),m.lamp,x,RMH+1.95,z); } }
// flat roof in few pieces: deck slabs, white parapet, team strip on the two lit sides
function lid(H,o,y,{p=.7,over=.2}={}){ const {mesh,bb,m,shade,pick,add,merge,at,GEO,bx}=H, C=RK(H), L=[], T=[], x0=o.x0-over,x1=o.x1+over,z0=o.z0,z1=o.z1+over, nx=Math.max(2,Math.round((x1-x0)/3.1)), nz=Math.max(2,Math.round((z1-z0)/3.1)), f=(a,b,k,n)=>a+(b-a)*k/n; bx(x0+.1,x1-.1,y-.3,y,z0+.1,z1-.1,m.dark);
  for(let i=0;i<nx;i++) for(let j=0;j<nz;j++) bb(L,f(x0+.3,x1-.3,i,nx)+.02,f(x0+.3,x1-.3,i+1,nx)-.02,y-.02,y+.08,f(z0+.3,z1-.3,j,nz)+.02,f(z0+.3,z1-.3,j+1,nz)-.02,shade(pick(C.DECK),.1)); const w=()=>shade(pick(C.WHITEB),.07);
  for(let i=0;i<nx;i++){ const a=f(x0,x1,i,nx)+.01,b=f(x0,x1,i+1,nx)-.01; [[z1-.32,z1],[z0,z0+.32]].forEach(([c,d])=>bb(L,a,b,y-.35,y+p,c,d,w())); T.push(at(GEO(b-a-.1,.3,.07),(a+b)/2,y+.12,z1+.03)); } for(let j=0;j<nz;j++){ const a=f(z0,z1,j,nz)+.01,b=f(z0,z1,j+1,nz)-.01; [[x1-.32,x1],[x0,x0+.32]].forEach(([c,d])=>bb(L,c,d,y-.35,y+p,a,b,w())); T.push(at(GEO(.07,.3,b-a-.1),x1+.03,y+.12,(a+b)/2)); } mesh(L); add(merge(T),m.team); }
// golden stone in big courses, few pieces. holes as in skin
const stone=(H,F,a,b,y0,y1,o={})=>H.skin(F,a,b,y0,y1,{tw:2.0,th:.95,cols:RK(H).JER,mt:H.m.any,...o});
// magazine block and generator wing: golden stone, flat white-edged roofs, hooded windows, blue-grey shutter, the board
function annex(H,{roof=1}={}){ const {face,bx,m,mesh,shade,pick,hazard,shutter,unit}=H, C=RK(H), AX=face('x',A.x1), AZ=face('z',A.z1), BX=face('x',B.x1), BZ=face('z',B.z1), door=[-1.5,4.3,0,3.4], L=[], G=[], Q=[], ww=1.6, wh=1.25, H0=P=>C.holes(P,ww,wh), wa=[[-5.6,3.6]], wb=[[5.6,2.3],[9.3,2.3]], wx=[[7.0,2.3]];
  bx(A.x0,A.x1,0,A.h,A.z0,A.z1,m.slab); bx(B.x0,B.x1,0,B.h,B.z0,B.z1,m.slab);
  stone(H,AZ,A.x0+.05,B.x0,.05,A.h-.3,{holes:[[-9.45,-7.65,0,2.7],...H0(wa)]}); stone(H,AX,A.z0+.05,A.z1-.05,.05,A.h-.3); stone(H,BX,B.z0+.05,B.z1-.05,.05,B.h-.3,{holes:[[door[0]-.5,door[1]+.5,0,3.5],...H0(wx)]}); stone(H,BZ,B.x0+.05,B.x1-.05,.05,B.h-.3,{holes:H0(wb)}); backs(H,A.x0,A.x1,A.z0,A.z1,0,A.h-.3,{tw:3.2,th:1.5,cols:C.JER,mt:m.any});
  // windows: two dark panes deep in a concrete hood
  [[AZ,wa],[BZ,wb],[BX,wx]].forEach(([F,P])=>P.forEach(([s,y])=>{ F.bx(s-ww/2,s+ww/2,y-wh/2,y+wh/2,0,.04,m.black); [0,1].forEach(i=>F.bb(G,s-ww/2+i*ww/2+.05,s-ww/2+(i+1)*ww/2-.05,y-wh/2+.05,y+wh/2-.05,.05,.1,shade(pick(H.R()<.25?H.WARM:H.GLASS),.3))); [[s-ww/2-.22,s-ww/2,y-wh/2-.2,y+wh/2+.2],[s+ww/2,s+ww/2+.22,y-wh/2-.2,y+wh/2+.2],[s-ww/2,s+ww/2,y+wh/2,y+wh/2+.2],[s-ww/2,s+ww/2,y-wh/2-.2,y-wh/2]].forEach(a=>F.bb(L,...a,0,.5,shade(pick(C.BETON),.07))); }));
  if(!roof){ mesh(L); mesh(G,m.pane); return; } lid(H,A,A.h); lid(H,{...B,z0:B.z0+.2},B.h);
  shutter(BX,door[0],door[1],.1,door[3],C.STEELB[1]); [door[0]-.45,door[1]].forEach(s=>hazard(BX,s,s+.45,0,door[3],0,.5,1));
  AZ.bx(-9.35,-7.75,0,2.6,0,.05,m.black); for(let k=0;k<3;k++) AZ.bb(L,-9.25+k*.49,-8.8+k*.49,.08,2.5,.05,.2,shade(C.GREENDK,.1)); AZ.bb(L,-9.9,-7.2,2.7,2.95,0,.95,shade(C.BETON[2],.05));
  C.hsign(AX,-7.4,3.5,'נ"מ',{size:1.75,pad:.5,frame:0}); [[BX,1.4,3.75],[AZ,-8.55,3.25]].forEach(([F,s,y])=>{ F.bb(L,s-.35,s+.35,y,y+.2,0,.8,[60,62,58]); F.bb(Q,s-.28,s+.28,y-.1,y,.3,.72,[255,226,160]); });
  mesh(L); mesh(G,m.pane); mesh(Q,m.sign); C.solar(7.9,-7.5,A.h+.05,{n:2,k:1.2,two:1}); C.solar(8.4,3.8,B.h+.05,{n:2,k:1.15}); unit(8.0,B.h+.05,.0,2.0,1.0,2.0,1); }
// ammunition hoist: slim shaft in blue-grey steel up the sunny face of the tower, with a loading door at the wing roof
function hoist(H,{top=PLY-.6,burnt=0}={}){ const {face,skin,bx,m,mesh,bb}=H, C=RK(H), q=burnt?C.soot(C.STEELB):C.STEELB; bx(HO.x0,HO.x1,B.h,top,HO.z0,HO.z1,burnt?m.rub:m.slab); skin(face('x',HO.x1),HO.z0+.05,HO.z1-.05,B.h+.05,top-.05,{tw:1.2,th:1.9,cols:q}); skin(face('z',HO.z1),HO.x0+.05,HO.x1-.05,B.h+.05,top-.05,{tw:1.5,th:1.9,cols:q});
  if(burnt) return; const L=[], F=face('x',HO.x1); F.bb(L,-.8,.8,B.h+.4,B.h+2.2,.1,.25,[88,104,112]); H.hazard(F,-1.0,-.8,B.h+.3,B.h+2.3,.05,.3,1); H.hazard(F,.8,1.0,B.h+.3,B.h+2.3,.05,.3,1); for(let y=B.h+4;y<top-1;y+=3.4) F.bb(L,-.95,.95,y,y+.22,.05,.4,CRM); mesh(L); }
// generator fuel tank in a low concrete bund, on the open corner
function fuel(H,{burnt=0}={}){ const {bx,m,mesh,at,cy,GEO,shade,pick,PI,bb}=H, L=[], x0=-10.6, x1=-4.4, z0=6.0, z1=9.4;
  bx(x0,x1,0,.25,z0,z1,m.slab); for(const [a,b,c,d] of [[x0,x1,z1-.3,z1],[x0,x1,z0,z0+.3],[x0,x0+.3,z0,z1],[x1-.3,x1,z0,z1]]) bx(a,b,0,.9,c,d,burnt?m.rub:m.slab);
  if(burnt){ L.push([at(cy(1.2,1.2,4.6,16),-7.5,1.0,7.7,0,.2,PI/2-.3),[50,48,46]]); mesh(L); return; }
  for(const x of [-9.4,-5.6]) L.push([at(GEO(.4,1.0,2.2),x,.75,7.7),[150,148,142]]);
  for(let k=0;k<5;k++) L.push([at(cy(1.25,1.25,1.0-.06,14),-9.5+k*1.0+.5,1.95,7.7,0,0,PI/2),shade([230,218,188],.05)]);
  L.push([at(cy(1.25,1.25,.08,14),-10.05,1.95,7.7,0,0,PI/2),[206,194,164]],[at(cy(1.25,1.25,.08,14),-4.95,1.95,7.7,0,0,PI/2),[206,194,164]]);
  L.push([at(cy(.25,.25,.5,10),-7.5,3.3,7.7),[120,124,128]],[at(GEO(.12,.12,3.0),-6.2,3.25,7.7),[224,170,40]],[at(cy(.08,.08,2.4,6),-4.6,1.2,6.4),[60,62,64]]);
  for(const s of [-1,1]) L.push([H.bg([-4.6,2.3,6.4],[-1.6,2.3,6.4+s*0],.07,.07,6),[60,62,64]]);
  mesh(L); const T=[at(cy(1.29,1.29,.25,14),-9.8,1.95,7.7,0,0,PI/2),at(cy(1.29,1.29,.25,14),-5.2,1.95,7.7,0,0,PI/2)]; H.add(H.merge(T),m.team); }
// tower dressing: vision slots, team band, caged ladder, warning lights
function towerDress(H){ const {face,mesh,bb,m,add,at,GEO}=H, L=[],Q=[], Z=face('z',TS), X=face('x',TS);
  for(let y=6.5;y<PLY-2;y+=4.2){ Z.bb(L,-1.6,-.4,y,y+.5,.08,.22,[40,44,48]); Z.bb(Q,-1.52,-.48,y+.08,y+.42,.12,.24,[80,128,140]); X.bb(L,-2.2,-1.4,y+1.4,y+1.8,.08,.22,[40,44,48]); }
  const T=[]; for(const F of [Z,X,face('z',-TS),face('x',-TS)]) for(let k=0;k<4;k++){ const s0=-TS+TC+.1+k*(2*TS-2*TC-.2)/4, s1=s0+(2*TS-2*TC-.2)/4-.12; const g=[]; F.bb(g,s0,s1,PLY-3.3,PLY-2.9,F.p>0?.1:-.16,F.p>0?.16:-.1,[1,1,1]); T.push(...g.map(e=>e[0])); }
  add(H.merge(T),m.team); mesh(L); mesh(Q,m.pane);
  for(const [x,z] of [[TS-TC/2,TS-TC/2],[TS-TC/2,-TS+TC/2]]) { add(new H.THREE.SphereGeometry(.18,8,6),m.lamp,x+.15,12.2,z+(z>0?.15:-.15)); } }

registerBuilding({ id:'il-flak', name:'Israeli anti-aircraft emplacement', role:'Rapid-fire air defence · 2 × 2 tiles', dist:80, ty:14.5, seed:SEED,
build(H){ annex(H); shaft(H); towerDress(H); hoist(H); stairs(H); platform(H); mount(H); radar(H); fuel(H); },
// 1: foundation, shaft starter walls with bars, annex footings, precast panels on dunnage
build1(H){ const {mesh,bb,shade,pick,at,GEO,bg,m,siteboard,CONC,PRIMER,YEL}=H; H.bx(-TS-.6,TS+.6,0,.4,-TS-.6,TS+.6,m.slab); H.bx(A.x0,A.x1,0,.35,A.z0,A.z1,m.slab); H.bx(B.x0,B.x1,0,.35,B.z0,B.z1,m.slab);
  shaft(H,{top:2.4}); const L=[]; for(let i=0;i<14;i++){ const t=i/14*2*Math.PI; L.push([bg([Math.cos(t)*2.7,2.4,Math.sin(t)*2.7],[Math.cos(t)*2.7,3.6,Math.sin(t)*2.7],.04,.04,4),[150,82,52]]); }
  for(let k=0;k<4;k++) L.push([at(GEO(2.4,.4,1.6),-6.5+(k%2)*.1,.55+(k>>1)*.45,5.0+(k%2)*1.7),shade(pick(k%2?RK(H).JER:CRC),.12)]); for(let k=0;k<6;k++) L.push([at(GEO(5,.22,.22),7.4,.5+(k>>1)*.25,-7.5+(k%3)*.3),shade(pick(PRIMER),.2)]);
  for(const [x,z] of [[A.x0+.3,A.z0+.3],[A.x1-.3,A.z0+.3],[B.x1-.3,B.z1-.3],[A.x0+.3,A.z1-.3]]) bb(L,x-.12,x+.12,.35,1.7,z-.12,z+.12,YEL); mesh(L); siteboard(-8.0,4.2,0); },
// 2: shaft climbing with its jump form, annex frame, first flights of stairs, scaffold
build2(H){ const {mesh,bb,shade,pick,at,GEO,m,siteboard,steelframe,scaffold,face}=H; const top=14.5; shaft(H,{top});
  const L=[]; for(const s of [-1,1]){ bb(L,-TS-1.2,TS+1.2,top-.1,top+.05,s*(TS+.1),s*(TS+1.2),[196,150,92]); bb(L,s*(TS+.1),s*(TS+1.2),top-.1,top+.05,-TS-1.2,TS+1.2,[196,150,92]); }
  for(const x of [-TS-1.15,TS+1.15]) for(const z of [-TS-1.15,TS+1.15]){ bb(L,x-.06,x+.06,top-2.4,top+1.2,z-.06,z+.06,[176,182,186]); }
  for(const s of [-1,1]){ bb(L,-TS-1.2,TS+1.2,top+1.0,top+1.1,s*(TS+1.15)-.05,s*(TS+1.15)+.05,[224,170,40]); bb(L,s*(TS+1.15)-.05,s*(TS+1.15)+.05,top+1.0,top+1.1,-TS-1.2,TS+1.2,[224,170,40]); bb(L,-TS,TS,top,top+1.8,s*(TS-.05)-.1,s*(TS-.05)+.1,[200,170,120]); }
  mesh(L); H.bx(A.x0,A.x1,0,.35,A.z0,A.z1,m.slab); H.bx(B.x0,B.x1,0,.35,B.z0,B.z1,m.slab);
  { const C=RK(H); C.cframe({x0:A.x0+.2,x1:A.x1-.2,z0:A.z0+.2,z1:A.z1-.2},[A.h-.3],{y0:.35,nx:5,nz:2,w:.5,slabs:0,props:0}); C.cframe({x0:B.x0+.2,x1:B.x1-.2,z0:B.z0+.2,z1:B.z1-.2},[B.h-.3],{y0:.35,nx:2,nz:3,w:.5,slabs:0,props:0}); const Q=[],q=()=>shade(pick(C.BETON),.1); [[A,A.h],[B,B.h]].forEach(([o,h])=>{ for(const [a,b,c,d] of [[o.x0,o.x1,o.z1-.5,o.z1],[o.x0,o.x1,o.z0,o.z0+.5],[o.x0,o.x0+.5,o.z0,o.z1],[o.x1-.5,o.x1,o.z0,o.z1]]) bb(Q,a,b,h-.75,h-.2,c,d,q()); }); for(let i=0;i<4;i++) bb(Q,A.x0+.4+i*2,A.x0+2.35+i*2,A.h-.2,A.h-.05,A.z0+.4,A.z1-.4,shade([196,150,92],.2)); mesh(Q);
    stone(H,face('x',B.x1),B.z0+.05,B.z1-.05,.35,1.4,{holes:[[-2,4.8,0,3]]}); stone(H,face('x',A.x1),A.z0+.05,A.z1-.05,.35,3.0); stone(H,face('z',A.z1),A.x0+.05,-3.4,.35,2.2); stone(H,face('z',B.z1),B.x0+.05,B.x1-.05,.35,2.2); [[A.x1-.4,A.x1-.02,A.z0,A.z1,2.9],[A.x0,-3.4,A.z1-.4,A.z1-.02,2.1],[B.x0,B.x1,B.z1-.4,B.z1-.02,2.1]].forEach(([a,b,c,d,h])=>H.bx(a,b,.35,h,c,d,m.slab)); }
  stairs(H,{upto:.45}); scaffold(face('z',B.z1),B.x0+.4,B.x1-.4,3.6,.3); siteboard(-8.0,4.2,0); },
// 3: shaft and deck done, cabinet set, gun module still on the wing roof, annex closed but one face, no radar mast
build3(H){ const {mesh,m,siteboard,scaffold,face,group}=H; annex(H); shaft(H); towerDress(H); hoist(H); stairs(H); platform(H,{rails:0}); mount(H,{gunOn:0}); fuel(H);
  const AZ=face('z',A.z1); scaffold(AZ,A.x0+.5,-3.6,5.4,.3); siteboard(-8.0,5.0,0);
  const g=group(7.3,B.h+.72,3.2); g.rotation.y=-1.45; const r=mount(H,{par:g,y:-.95,elev:0}); g.scale.setScalar(.85); },
// 1 destroyed: deck torn off and tipped, gun mount thrown onto the wing, shaft top shattered, annex burnt out
destroyed1(H){ const {mesh,m,scorch,rubble,broken,face,group,at,GEO}=H; scorch(-11.2,11.2,-11.2,9.2);
  shaft(H,{burnt:1,top:16.4,core:9.5,cut:(i,u,y)=>y>9+6.5*Math.abs(Math.sin(i*1.7+u*3))});
  H.bx(A.x0,A.x1,0,.5,A.z0,A.z1,m.slab); H.bx(B.x0,B.x1,0,.5,B.z0,B.z1,m.slab);
  { const C=RK(H), O={kind:'stone',len:2.0,h:.95}, fl=C.flip; C.brokenwall(face('z',A.z1),A.x0,B.x0,s=>5.8-Math.abs(s+3)*.35,O); C.brokenwall(face('x',A.x1),A.z0,A.z1,s=>5.2+Math.sin(s)*.5,O); C.brokenwall(fl(face('z',A.z0+.1)),A.x0,A.x1,s=>5.8-Math.max(0,s)*.25,O); C.brokenwall(fl(face('x',A.x0+.1)),A.z0,A.z1,s=>5.2,O);
    C.brokenwall(face('x',B.x1),B.z0,B.z1,s=>3.8-Math.abs(s-2)*.3,O); C.brokenwall(face('z',B.z1),B.x0,B.x1,s=>3.6,O); C.brokenroof({kind:'flat',...A,x0:A.x0+.5,x1:A.x1-.5,y:A.h-1.2,p:.6,over:0,keep:.5,drop:4}); C.brokenroof({kind:'flat',...B,x1:B.x1-.5,y:B.h-1.1,p:.6,over:0,keep:.4,drop:3}); }
  stairs(H,{upto:.55,burnt:1}); hoist(H,{top:11,burnt:1}); fuel(H,{burnt:1});
  const p=group(-1.8,10.8,-1.4); p.rotation.set(.5,.3,-.3); const q=group(0,-PLY,0,p); platform(H,{burnt:1,rails:0,y:PLY,par:q}); 
  const g=group(-6.9,1.6,5.9); g.rotation.set(-.3,2.4,.5); mount(H,{par:g,y:-1.0,burnt:1,elev:-.2});
  { const C=RK(H), K={cols:[...C.soot(C.JER),...C.soot(CRC),...C.JER.map(q=>q.map(v=>v*.72))]}; rubble(-10.8,10.8,-10.8,9.0,2.0,130,{ember:.08,...K}); rubble(A.x0,A.x1,A.z0,A.z1,2.6,60,{ember:.1,...K}); }
  H.add(H.merge([at(GEO(1.4,.22,.06),-6.0,3.2,A.z1+.08,0,0,.2)]),m.team); },
// 2 destroyed: shaft stump, heap over the footprint, the burnt gun turret on top of it
destroyed2(H){ const {m,scorch,rubble,group,broken,face}=H; scorch(-11.2,11.2,-11.2,9.2); shaft(H,{burnt:1,top:4.6,core:2.4,cut:(i,u,y)=>y>2.2+2.4*Math.abs(Math.sin(i*2.3+u*4))});
  { const C=RK(H), O={kind:'stone',len:2.0,h:.95}, K={cols:[...C.soot(C.JER),...C.soot(CRC),...C.JER.map(q=>q.map(v=>v*.74)),...C.soot(C.WHITEB)]}; C.brokenwall(face('z',A.z1),A.x0,B.x0,s=>1.6,O); C.brokenwall(face('x',A.x1),A.z0,A.z1,s=>2.2,O); C.brokenwall(face('x',B.x1),B.z0,B.z1,s=>1.5,O); C.brokenwall(face('z',B.z1),B.x0,B.x1,s=>1.3,O);
    rubble(-11,11,-11,9.0,2.4,260,{ember:.05,...K}); rubble(A.x0,A.x1,A.z0,A.z1,2.8,90,K); }
  const g=group(2.6,1.75,1.6); g.rotation.set(.12,.5,-.12); const r=mount(H,{par:g,burnt:1,elev:0}); while(g.children.length) g.remove(g.children[0]); r.T.position.set(-.6,-1.2,0); r.T.scale.setScalar(1.25); g.add(r.T); }
}); }
