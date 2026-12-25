// Russian anti-aircraft emplacement (ru-flak), 2 × 2 tiles: the same plan as `flak`. Kept: the gun high on its tower, the octagonal deck with rails,
// the switchback stair on the shaded face, the hoist on the sunny face, the magazine block, the loading wing, the search radar mast, the fuel tank.
// Russian: red brick tower with pale corner piers and bands, brick blocks under green sheet-metal roofs, a red and white flue, the sign ПВО (air
// defence), and a twin 23 mm type mount: two long barrels with flared flash hiders, a round magazine on each side, ring sights, a small dish.
// MOVING PARTS ARE THE SAME AS `flak`: `mount` scaled SC at (0,PLY,0), `turret` (userData.part 'TR') at (0,MOUNT,0) in it turns about Y, `barrel` ('E')
// at (0,EY,0) elevates about Z (rest ELEV), the empty `muzzle` is at TIP, midway between the two barrels. Never change these without the US file.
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
const DG=[[62,96,80],[54,86,72],[71,106,89],[48,79,66],[66,100,84]];                        // green sheet metal
const PREC=[[186,184,176],[176,174,166],[196,194,186],[168,166,158]], GG=[[112,132,86],[104,123,79],[120,141,94]], GD=[[78,95,61],[71,87,55]];   // pale piers; gun greens
const RA={x0:A.x0+.3,x1:A.x1-.3,z0:A.z0+.3,z1:A.z1,y:A.h,h:2.3,over:.45,kind:'hip',cols:DG,tw:.85,th:1.6,s:.8,snow:0};     // roofs, shared by all states
const RB={x0:B.x0+.3,x1:B.x1-.3,z0:B.z0,z1:B.z1-.3,y:B.h,h:1.0,run:1.2,over:.45,kind:'skirt',cols:DG,tw:.85,th:1.4,s:.8,snow:0}, BTOP=B.h+1.0;
const RK=H=>H.ruKit||(H.ruKit=RU(H));
const MG=[[150,156,160],[160,166,170],[142,148,152],[168,172,175]], WH=[[236,236,232],[228,229,226],[242,242,238]];

// brick shaft: courses with pale bands on the four faces, pale concrete piers on the chamfers. top limits the height, cut(u,y) knocks panels out
function shaft(H,{top=PLY,burnt=0,cut,core}={}){ const {PI,m,BURNT}=H, C=RK(H), O=oct(TS,TC);
  H.frustum(oct(TS-.12,TC-.05),oct(TS-.12,TC-.05),0,core||top,m.black);
  const FS=[H.face('x',TS),null,H.face('z',TS),null,C.flip(H.face('x',-TS)),null,C.flip(H.face('z',-TS)),null], bands=[]; for(let y=2.9;y<top;y+=PLY/7) bands.push(y);
  for(let i=0;i<8;i++){ const a=O[i],b=O[(i+1)%8], len=Math.hypot(b[0]-a[0],b[1]-a[1]), mid=[(a[0]+b[0])/2,0,(a[1]+b[1])/2], nv=Math.max(1,Math.round(top/1.55));
    if(!(i%2)&&!cut){ C.brick(FS[i],-TS+TC,TS-TC,0,top,{bands,len:1.55,h:.6}); continue; }
    const P=(u,v)=>[a[0]+(b[0]-a[0])*u,top*v,a[1]+(b[1]-a[1])*u];
    loft(H,P,()=>mid,Math.max(1,Math.round(len/(i%2?1.4:1.0))),i%2?nv:Math.round(top/.6),{cols:i%2?(burnt?BURNT:PREC):C.burn(C.BRICK),off:i%2?.2:.12,var:.16,core:0,skip:cut?((u,v)=>cut(i,u,v*top)):undefined}); } }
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
// the gun mount: fixed pedestal, turning carriage with seats and shield, elevating twin gun with round magazines, ring sights and dish
function mount(H,{par,burnt=0,y=PLY,gunOn=1,elev=ELEV}={}){ const {group,add,merge,m,shade,pick,at,GEO,cy,PI,bg,THREE}=H, MO=group(0,y,0,par||H.root); MO.name='mount'; MO.scale.setScalar(SC); y=0;
  const P=MO, G=burnt?[[60,60,52],[72,70,60]]:GG, D=burnt?[[46,44,42],[56,52,50]]:GD, DK=burnt?[40,38,36]:[46,48,46], W=burnt?[[86,84,80]]:[[206,210,206],[196,200,196]], L=[], g=()=>shade(pick(G),.1), d=()=>shade(pick(D),.1);
  // fixed pedestal: eight-sided, bolted plates, splayed foot, cable box
  add(cy(1.75,1.95,MOUNT-.1,8),burnt?m.rub:m.dark,0,y+(MOUNT-.1)/2,0,P).rotation.y=PI/8;
  for(let i=0;i<8;i++){ const t=i/8*2*PI, r=1.74; L.push([at(GEO(.1,1.15,1.3),Math.cos(t)*r,y+.72,Math.sin(t)*r,0,-t,0),g()],[at(GEO(.5,.14,1.5),Math.cos(t)*1.95,y+.07,Math.sin(t)*1.95,0,-t,0),d()],[at(GEO(.12,.5,.7),Math.cos(t)*(r+.04),y+.66,Math.sin(t)*(r+.04),0,-t,0),d()]); }
  L.push([at(cy(1.9,1.9,.12,24),0,y+MOUNT-.06,0),[84,90,80]],[at(GEO(.7,.8,1.0),-2.1,.5,1.5),d()]); add(merge(L),m.any,0,0,0,P);
  if(!burnt){ const B=[]; for(let i=0;i<8;i++){ const t=i/8*2*PI; B.push(at(GEO(.06,.17,1.25),Math.cos(t)*1.82,y+1.36,Math.sin(t)*1.82,0,-t,0)); } add(merge(B),m.team,0,0,0,P); }
  if(!gunOn) return null;
  const T=group(0,y+MOUNT,0,P); T.name='turret'; T.userData.part='TR';
  const K=[]; K.push([at(cy(1.8,1.85,.14,24),0,.07,0),[80,86,76]],[at(cy(2.25,2.25,.12,24),0,.24,0),d()],[at(GEO(2.6,.5,1.9),-.1,.52,0),g()]);
  for(let i=0;i<22;i++){ const t=i/22*2*PI; K.push([at(GEO(.12,.18,.55),Math.cos(t)*2.23,.24,Math.sin(t)*2.23,0,-t,0),g()]); }
  for(const s of [-1,1]){ // cheeks with ribs up to the trunnions, gunners' seats, handwheels
    K.push([at(GEO(1.5,1.2,.2),0,1.25,s*.82),g()],[at(GEO(1.0,.9,.2),0,2.05,s*.82),g()],[at(cy(.42,.42,.24,14),0,EY,s*.84,PI/2),d()]); for(const x of [-.55,.55]) K.push([at(GEO(.12,1.6,.12),x,1.3,s*.97),d()]);
    K.push([at(GEO(.75,.14,.75),-1.75,1.05,s*.72),d()],[at(GEO(.14,.85,.75),-2.12,1.45,s*.72,0,0,.15),d()],[at(cy(.08,.08,.8,6),-1.75,.65,s*.72),DK],[at(cy(.36,.36,.07,12),-.95,1.75,s*1.05,PI/2),DK],[at(cy(.36,.36,.07,12),-1.0,1.5,s*.35,0,0,PI/2),DK]); }
  // low splinter shield: curved front in plates, open in the middle for the guns
  for(const s of [-1,1]) for(let k=0;k<4;k++){ const t=s*(.3+k*.36), r=2.12; for(let j=0;j<2;j++) K.push([at(GEO(.12,.78-(j?.0:.02),.74),Math.cos(t)*r-(j?.06:0),.72+j*.8-(j&&k===3?.12:0),Math.sin(t)*r,0,-t,.07),g()]); K.push([at(GEO(.2,.08,.76),Math.cos(t)*r-.1,1.92-(k===3?.12:0),Math.sin(t)*r,0,-t,0),d()]); }
  add(merge(K),m.any,0,0,0,T);
  const E=group(0,EY,0,T); E.name='barrel'; E.userData.part='E'; E.rotation.z=elev;
  const Q=[], X=(r0,r1,x0,x1,yy,z,q,s=14)=>Q.push([at(cy(r1,r0,x1-x0,s),(x0+x1)/2,yy,z,0,0,-PI/2),q]);
  Q.push([at(GEO(2.5,.4,1.3),.1,.1,0),g()],[at(GEO(.4,.75,1.5),1.2,.35,0),d()],[at(GEO(.35,.6,1.4),-1.1,.3,0),d()],[at(cy(.13,.13,2.0,8),0,0,0,PI/2),DK]);
  for(const s of [-1,1]){ const z=s*.42;
    // receiver, cooled jacket, thin barrel, flared flash hider ending at the muzzle point
    Q.push([at(GEO(2.0,.5,.5),-.15,.55,z),g()],[at(GEO(.9,.14,.4),-.2,.86,z),d()]); X(.24,.21,.85,1.5,.55,z,d()); X(.19,.18,1.5,3.0,.55,z,DK); for(let k=0;k<4;k++) X(.24,.24,1.62+k*.38,1.74+k*.38,.55,z,[70,74,68]); X(.14,.13,3.0,4.35,.55,z,DK); X(.14,.3,4.2,4.72,.55,z,[62,64,60]); X(.24,.24,4.71,4.75,.55,z,[14,14,14]);
    // round magazine: ribbed drum with a hub, feed throat over the cheek
    const c=s*1.5; Q.push([at(cy(.92,.92,.5,22),-.1,.55,c,PI/2),g()],[at(cy(.97,.97,.1,22),-.1,.55,c+s*.24,PI/2),d()],[at(cy(.97,.97,.1,22),-.1,.55,c-s*.24,PI/2),d()],[at(cy(.3,.36,.16,12),-.1,.55,c+s*.32,PI/2),d()],[at(GEO(.8,.32,.8),-.1,1.05,s*.95),d()]);
    for(let k=0;k<8;k++){ const a=k/8*2*PI; Q.push([at(GEO(.62,.09,.08),-.1+Math.cos(a)*.55,.55+Math.sin(a)*.55,c+s*.29,0,0,a),[118,136,96]]); } }
  // two ring sights on a cross arm: rims, inner ring, spokes
  { const S=(x,yy,z,r)=>{ for(const [q,t] of [[r,.06],[r*.45,.04]]) Q.push([at(new THREE.TorusGeometry(q,t,5,18),x,yy,z,0,PI/2,0),burnt?DK:[34,36,34]]); for(let k=0;k<4;k++) Q.push([at(GEO(.05,2*r,.05),x,yy,z,k*PI/4),burnt?DK:[34,36,34]]); };
    S(.95,1.85,-.72,.58); S(.95,1.85,.72,.58); Q.push([at(GEO(.14,.14,1.7),.95,1.2,0),d()],[at(GEO(.16,.7,.16),.95,.95,0),d()]); }
  // small fire-control dish behind the guns, turned to the sky with them
  { Q.push([at(cy(.2,.26,1.4,8),-.95,1.35,0),d()],[at(GEO(.7,.6,.7),-1.0,2.15,0),d()]);
    Q.push([at(cy(1.0,.35,.4,18),-.45,2.15,0,0,0,-PI/2),shade(pick(W),.03)],[at(cy(.9,.3,.06,18),-.235,2.15,0,0,0,-PI/2),[150,156,152]],[at(cy(1.04,1.04,.08,18),-.24,2.15,0,0,0,-PI/2),shade(pick(W),.03)],[at(cy(.55,.55,.05,16),-.2,2.15,0,0,0,-PI/2),[176,182,178]],[at(cy(.05,.05,.8,6),.15,2.15,0,0,0,PI/2),DK],[at(cy(.16,.16,.2,8),.5,2.15,0,0,0,PI/2),[170,60,46]]); }
  if(burnt) Q.forEach(e=>e[1]=shade(e[1],.3));
  add(merge(Q),m.any,0,0,0,E);
  if(!burnt){ const B=[at(cy(1.07,1.07,.14,18),-.36,2.15,0,0,0,-PI/2)]; for(const s of [-1,1]) B.push(at(cy(.945,.945,.16,22),-.1,.55,s*1.5,PI/2)); add(merge(B),m.team,0,0,0,E); }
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
function radar(H,{burnt=0}={}){ const {lattice,mesh,at,GEO,cy,m,add,bg}=H, [x,z]=RM, L=[]; for(let k=0;k<4;k++) lattice(L,[x,PLY+(RMH-PLY)*k/4,z],[x,PLY+(RMH-PLY)*(k+1)/4,z],[1,0,0],[0,0,1],.32,burnt?[90,86,82]:k%2?[222,222,216]:[176,52,42],.08);
  // open curved reflector: slats on ribs, feed horn on a boom in front
  L.push([at(GEO(.9,.12,.9),x,RMH,z),[96,100,104]],[at(cy(.3,.34,.6,10),x,RMH+.3,z),[92,110,72]]);
  { const G=(g,q)=>{ g.rotateY(-.35); g.translate(x,RMH+1.45,z); L.push([g,q]); }, ps=(u,v)=>[-.15+u*u*.95+v*v*.35,v*.85,u*2.0]; for(let j=0;j<7;j++) for(let i=0;i<6;i++){ const v=-1+j/3, a=ps(-1+i/3,v), b=ps(-1+(i+1)/3,v); G(bg(a,b,.06,.06,4),[214,218,214]); } for(let i=0;i<=6;i++) for(let j=0;j<4;j++){ const u=-1+i/3, a=ps(u,-1+j/2), b=ps(u,-1+(j+1)/2); G(bg(a,b,.045,.045,4),[160,168,162]); } G(bg([-.2,-.9,0],[1.35,-.35,0],.07,.07,5),[92,110,72]); G(at(GEO(.4,.4,.4),1.4,-.2,0),[92,110,72]); G(at(GEO(.4,1.3,.5),-.35,-.3,0),[92,110,72]); }
  add(H.merge(L),m.any); if(!burnt){ add(cy(.55,.55,1.0,8),m.team,x,RMH-1.6,z); add(new H.THREE.SphereGeometry(.2,8,6),m.lamp,x,RMH+2.55,z); } }
// magazine block and generator wing
function annex(H,{roof=1}={}){ const {face,bx,m,mesh,bb,unit,hazard,shutter,at,cy}=H, C=RK(H);
  const AX=face('x',A.x1), AZ=face('z',A.z1), BX=face('x',B.x1), BZ=face('z',B.z1), door=[-1.5,4.3,0,3.75], ba=[1.0,5.5], bb2=[1.0];
  bx(A.x0,A.x1,0,A.h,A.z0,A.z1,m.slab); bx(B.x0,B.x1,0,B.h,B.z0,B.z1,m.slab);
  const pd=[[-9.35,-7.75,0,2.7]], wa=[[-5.6,3.2]], wb=[[5.6,2.5],[9.3,2.5]], wx=[[7.0,2.4]];
  C.brick(AZ,A.x0,B.x0,0,A.h,{len:1.6,h:.6,bands:ba,holes:[...pd,...C.holes(wa,1.5,1.9)]}); C.brick(AX,A.z0,A.z1,0,A.h,{len:1.6,h:.6,bands:ba});
  C.brick(BX,B.z0,B.z1,0,B.h,{len:1.6,h:.6,bands:bb2,holes:[door,...C.holes(wx,1.5,1.7)]}); C.brick(BZ,B.x0,B.x1,0,B.h,{len:1.6,h:.6,bands:bb2,holes:C.holes(wb,1.5,1.7)});
  C.brick(C.flip(face('x',A.x0)),A.z0,A.z1,0,A.h,{len:1.6,h:.6,bands:ba}); C.brick(C.flip(face('z',A.z0)),A.x0,A.x1,0,A.h,{len:1.6,h:.6,bands:ba});
  C.quoins(A.x1,A.z0,0,A.h,1,-1); C.quoins(B.x1,B.z1,0,B.h,1,1); C.quoins(A.x0,A.z1,0,A.h,-1,1);
  C.windows(AZ,wa,1.5,1.9,{k:.8}); C.windows(BZ,wb,1.5,1.7,{k:.8}); C.windows(BX,wx,1.5,1.7,{k:.8});
  if(!roof) return; C.seamroof(RA); C.seamroof(RB);
  shutter(BX,door[0],door[1],.1,door[3],[84,112,88]); hazard(BX,door[0]-.5,door[0],0,door[3]+.1,0,.55,1); hazard(BX,door[1],door[1]+.5,0,door[3]+.1,0,.55,1); BX.bx(door[0]-.7,door[1]+.7,door[3],door[3]+.35,0,.7,m.white);
  C.doors(AZ,-8.55,1.5,2.6,{q:[70,100,76]}); C.hsign(AX,-7.4,3.35,'ПВО',{size:1.4}); C.star(BX,-2.75,2.6,.62,{q:[178,38,30],d:.16});
  const L=[],Q=[]; [[BX,1.4,4.15],[AZ,-8.55,3.3]].forEach(([F,s,y])=>{ F.bb(L,s-.35,s+.35,y,y+.25,0,.9,[52,60,66]); F.bb(Q,s-.28,s+.28,y-.1,y,.3,.82,[255,226,160]); }); mesh(L); mesh(Q,m.sign);
  unit(7.0,BTOP,5.6,2.2,1.0,2.2,1); C.stack(8.4,-1.2,B.h+6.4,.6,{y0:B.h+.4,bands:5,band:0}); C.chimney(-7.6,-7.5,A.h+1.2,A.h+3.5,{w:1.1,d:1.1}); C.chimney(6.4,-7.5,A.h+1.2,A.h+3.5,{w:1.1,d:1.1}); }
// ammunition hoist: slim clad shaft up the sunny face of the tower, with a loading door at the wing roof
function hoist(H,{top=PLY-.6,burnt=0}={}){ const {face,skin,bx,m,mesh,bb,BURNT}=H; bx(HO.x0,HO.x1,B.h,top,HO.z0,HO.z1,burnt?m.rub:m.slab); skin(face('x',HO.x1),HO.z0+.05,HO.z1-.05,B.h+.05,top-.05,{tw:1.2,th:1.7,cols:burnt?BURNT:DG}); skin(face('z',HO.z1),HO.x0+.05,HO.x1-.05,B.h+.05,top-.05,{tw:1.2,th:1.7,cols:burnt?BURNT:DG});
  if(burnt) return; const L=[], F=face('x',HO.x1); F.bb(L,-.8,.8,BTOP+.4,BTOP+2.2,.1,.25,[150,156,150]); H.hazard(F,-1.0,-.8,BTOP+.3,BTOP+2.3,.05,.3,1); H.hazard(F,.8,1.0,BTOP+.3,BTOP+2.3,.05,.3,1); RK(H).star(F,0,top-3.2,.85,{q:[196,44,34],d:.3}); for(let y=BTOP+4;y<top-5;y+=3.4) F.bb(L,-.9,.9,y,y+.12,.05,.35,[214,220,222]); mesh(L); }
// generator fuel tank in a low concrete bund, on the open corner
function fuel(H,{burnt=0}={}){ const {bx,m,mesh,at,cy,GEO,shade,pick,PI,bb}=H, L=[], x0=-10.6, x1=-4.4, z0=6.0, z1=9.4;
  bx(x0,x1,0,.25,z0,z1,m.slab); for(const [a,b,c,d] of [[x0,x1,z1-.3,z1],[x0,x1,z0,z0+.3],[x0,x0+.3,z0,z1],[x1-.3,x1,z0,z1]]) bx(a,b,0,.9,c,d,burnt?m.rub:m.slab);
  if(burnt){ L.push([at(cy(1.2,1.2,4.6,16),-7.5,1.0,7.7,0,.2,PI/2-.3),[50,48,46]]); mesh(L); return; }
  for(const x of [-9.4,-5.6]) L.push([at(GEO(.4,1.0,2.2),x,.75,7.7),[150,148,142]]);
  for(let k=0;k<5;k++) L.push([at(cy(1.25,1.25,1.0-.06,18),-9.5+k*1.0+.5,1.95,7.7,0,0,PI/2),shade([206,210,202],.05)]);
  L.push([at(cy(1.25,1.25,.08,18),-10.05,1.95,7.7,0,0,PI/2),[200,200,196]],[at(cy(1.25,1.25,.08,18),-4.95,1.95,7.7,0,0,PI/2),[200,200,196]]);
  L.push([at(cy(.25,.25,.5,10),-7.5,3.3,7.7),[120,124,128]],[at(GEO(.12,.12,3.0),-6.2,3.25,7.7),[224,170,40]],[at(cy(.08,.08,2.4,6),-4.6,1.2,6.4),[60,62,64]]);
  for(const s of [-1,1]) L.push([H.bg([-4.6,2.3,6.4],[-1.6,2.3,6.4+s*0],.07,.07,6),[60,62,64]]);
  mesh(L); { const G=[]; RK(H).letters(G,H.face('z',7.7+1.22),-7.5,1.95,'ГСМ',1.05,[178,38,30],{d0:-.1,d1:.12}); H.mesh(G,m.sign); }
  const T=[]; for(const x of [-9.9,-5.1]) T.push(at(cy(1.29,1.29,.2,18),x,1.95,7.7,0,0,PI/2)); H.add(H.merge(T),m.team); }
// tower dressing: vision slots, team band, caged ladder, warning lights
function towerDress(H){ const {face,mesh,bb,m,add,at,GEO}=H, L=[],Q=[], Z=face('z',TS), X=face('x',TS);
  for(let y=6.5;y<PLY-2;y+=4.2){ Z.bb(L,-1.6,-.4,y,y+.5,.08,.22,[40,44,48]); Z.bb(Q,-1.52,-.48,y+.08,y+.42,.12,.24,[80,128,140]); X.bb(L,-2.2,-1.4,y+1.4,y+1.8,.08,.22,[40,44,48]); }
  const T=[]; for(const F of [Z,X,face('z',-TS),face('x',-TS)]) for(let k=0;k<4;k++){ const s0=-TS+TC+.1+k*(2*TS-2*TC-.2)/4, s1=s0+(2*TS-2*TC-.2)/4-.12; const g=[]; F.bb(g,s0,s1,PLY-3.3,PLY-2.9,F.p>0?.1:-.16,F.p>0?.16:-.1,[1,1,1]); T.push(...g.map(e=>e[0])); }
  add(H.merge(T),m.team); mesh(L); mesh(Q,m.pane);
  for(const [x,z] of [[TS-TC/2,TS-TC/2],[TS-TC/2,-TS+TC/2]]) { add(new H.THREE.SphereGeometry(.18,8,6),m.lamp,x+.15,12.2,z+(z>0?.15:-.15)); } }

registerBuilding({ id:'ru-flak', name:'Russian Anti-aircraft Emplacement', role:'Rapid-fire air defence · 2 × 2 tiles', dist:80, ty:14.5, seed:SEED,
build(H){ annex(H); shaft(H); towerDress(H); hoist(H); stairs(H); platform(H); mount(H); radar(H); fuel(H); },
// 1: foundation, shaft starter walls with bars, annex footings, precast panels on dunnage
build1(H){ const {mesh,bb,shade,pick,at,GEO,bg,m,siteboard,CONC,PRIMER,YEL}=H; H.bx(-TS-.6,TS+.6,0,.4,-TS-.6,TS+.6,m.slab); H.bx(A.x0,A.x1,0,.35,A.z0,A.z1,m.slab); H.bx(B.x0,B.x1,0,.35,B.z0,B.z1,m.slab);
  shaft(H,{top:2.4}); const L=[]; for(let i=0;i<14;i++){ const t=i/14*2*Math.PI; L.push([bg([Math.cos(t)*2.7,2.4,Math.sin(t)*2.7],[Math.cos(t)*2.7,3.6,Math.sin(t)*2.7],.04,.04,4),[150,82,52]]); }
  for(let k=0;k<4;k++) L.push([at(GEO(2.4,.4,1.6),-6.5+(k%2)*.1,.55+(k>>1)*.45,5.0+(k%2)*1.7),shade(k%3?[150,72,52]:[206,191,162],.2)]); for(let k=0;k<6;k++) L.push([at(GEO(5,.22,.22),7.4,.5+(k>>1)*.25,-7.5+(k%3)*.3),shade(pick(PRIMER),.2)]);
  for(const [x,z] of [[A.x0+.3,A.z0+.3],[A.x1-.3,A.z0+.3],[B.x1-.3,B.z1-.3],[A.x0+.3,A.z1-.3]]) bb(L,x-.12,x+.12,.35,1.7,z-.12,z+.12,YEL); mesh(L); siteboard(-8.0,4.2,0); },
// 2: shaft climbing with its jump form, annex frame, first flights of stairs, scaffold
build2(H){ const {mesh,bb,shade,pick,at,GEO,m,siteboard,steelframe,scaffold,face}=H; const top=14.5; shaft(H,{top});
  const L=[]; for(const s of [-1,1]){ bb(L,-TS-1.2,TS+1.2,top-.1,top+.05,s*(TS+.1),s*(TS+1.2),[196,150,92]); bb(L,s*(TS+.1),s*(TS+1.2),top-.1,top+.05,-TS-1.2,TS+1.2,[196,150,92]); }
  for(const x of [-TS-1.15,TS+1.15]) for(const z of [-TS-1.15,TS+1.15]){ bb(L,x-.06,x+.06,top-2.4,top+1.2,z-.06,z+.06,[176,182,186]); }
  for(const s of [-1,1]){ bb(L,-TS-1.2,TS+1.2,top+1.0,top+1.1,s*(TS+1.15)-.05,s*(TS+1.15)+.05,[224,170,40]); bb(L,s*(TS+1.15)-.05,s*(TS+1.15)+.05,top+1.0,top+1.1,-TS-1.2,TS+1.2,[224,170,40]); bb(L,-TS,TS,top,top+1.8,s*(TS-.05)-.1,s*(TS-.05)+.1,[200,170,120]); }
  mesh(L); H.bx(A.x0,A.x1,0,.35,A.z0,A.z1,m.slab); H.bx(B.x0,B.x1,0,.35,B.z0,B.z1,m.slab);
  steelframe(A.x0+.3,A.x1-.3,A.z0+.3,A.z1-.3,A.h,{nx:4,nz:2,floors:2}); steelframe(B.x0+.3,B.x1-.3,B.z0+.3,B.z1-.3,B.h,{nx:2,nz:3,floors:1}); { const C=RK(H); C.roofframe({...RA,part:.3}); C.roofframe({...RB,deck:0}); C.brick(face('x',B.x1),B.z0,B.z1,0,1.4,{bands:[1.0],holes:[[-1.5,4.3,0,3]]}); C.brick(face('x',A.x1),A.z0,A.z1,0,2.6,{bands:[1.0]}); C.brick(face('z',A.z1),A.x0,-3.4,0,2.0,{bands:[1.0]}); }
  stairs(H,{upto:.45}); scaffold(face('z',B.z1),B.x0+.4,B.x1-.4,3.6,.3); siteboard(-8.0,4.2,0); },
// 3: shaft and deck done, cabinet set, gun module still on the wing roof, annex closed but one face, no radar mast
build3(H){ const {mesh,m,siteboard,scaffold,face,group}=H; annex(H); shaft(H); towerDress(H); hoist(H); stairs(H); platform(H,{rails:0}); mount(H,{gunOn:0}); fuel(H);
  const AZ=face('z',A.z1); scaffold(AZ,A.x0+.5,-3.6,5.4,.3); siteboard(-8.0,5.6,0);
  const g=group(7.3,BTOP+.72,3.2); g.rotation.y=-1.45; const r=mount(H,{par:g,y:-.95,elev:0}); g.scale.setScalar(.85); },
// 1 destroyed: deck torn off and tipped, gun mount thrown onto the wing, shaft top shattered, annex burnt out
destroyed1(H){ const {mesh,m,scorch,rubble,broken,face,group,at,GEO}=H; scorch(-11.2,11.2,-11.2,9.2);
  shaft(H,{burnt:1,top:16.4,core:9.5,cut:(i,u,y)=>y>9+6.5*Math.abs(Math.sin(i*1.7+u*3))});
  H.bx(A.x0,A.x1,0,.5,A.z0,A.z1,m.slab); H.bx(B.x0,B.x1,0,.5,B.z0,B.z1,m.slab);
  { const C=RK(H), O={kind:'brick',bands:[1.0]}; C.brokenwall(face('z',A.z1),A.x0,B.x0,s=>5.4-Math.abs(s+4)*.3,O); C.brokenwall(face('x',A.x1),A.z0,A.z1,s=>4.8,O); C.brokenwall(C.flip(face('z',A.z0)),A.x0,A.x1,s=>5.8-Math.max(0,s)*.2,O); C.brokenwall(C.flip(face('x',A.x0)),A.z0,A.z1,s=>5.2,O);
    C.brokenwall(face('x',B.x1),B.z0,B.z1,s=>3.6-Math.abs(s-2)*.25,O); C.brokenwall(face('z',B.z1),B.x0,B.x1,s=>3.4,O); C.brokenroof({...RA,y:A.h-1.4,keep:.35}); C.sheetfall(5,10,-2,8,14,DG,1.4); }
  stairs(H,{upto:.55,burnt:1}); hoist(H,{top:11,burnt:1}); fuel(H,{burnt:1});
  const p=group(-1.8,10.8,-1.4); p.rotation.set(.5,.3,-.3); const q=group(0,-PLY,0,p); platform(H,{burnt:1,rails:0,y:PLY,par:q}); 
  const g=group(-7.4,1.6,6.2); g.rotation.set(-.3,2.4,.5); mount(H,{par:g,y:-1.0,burnt:1,elev:-.2});
  rubble(-10.8,10.8,-10.8,9.0,2.0,170,{ember:.08}); rubble(A.x0,A.x1,A.z0,A.z1,2.6,80,{ember:.1});
  H.add(H.merge([at(GEO(1.4,.22,.06),-6.0,3.2,A.z1+.08,0,0,.2)]),m.team); },
// 2 destroyed: shaft stump, heap over the footprint, white radome shell on top of it
destroyed2(H){ const {m,scorch,rubble,group,broken,face}=H; scorch(-11.2,11.2,-11.2,9.2); shaft(H,{burnt:1,top:4.6,core:2.4,cut:(i,u,y)=>y>2.2+2.4*Math.abs(Math.sin(i*2.3+u*4))});
  { const C=RK(H), O={kind:'brick'}; C.brokenwall(face('z',A.z1),A.x0,B.x0,s=>1.4,O); C.brokenwall(face('x',B.x1),B.z0,B.z1,s=>1.2,O); C.sheetfall(-10,10,-10,8,26,DG,2.0); }
  rubble(-11,11,-11,9.0,2.4,260,{ember:.05}); rubble(A.x0,A.x1,A.z0,A.z1,2.8,90);
  const g=group(5.4,2.0,4.4); g.rotation.set(.35,.6,-.1); const r=mount(H,{par:g,burnt:1,elev:0}); while(g.children.length) g.remove(g.children[0]); r.E.position.set(-1,0,0); r.E.scale.setScalar(1.1); g.add(r.E); }
}); }
